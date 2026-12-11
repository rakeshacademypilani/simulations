/* =====================================================================
   PS core: namespace, helpers, event bus, saved state, reading depth
   and the progress registry. Loaded first; everything else plugs in here.

   Plain scripts (no modules, no build step) so the experience also runs
   when index.html is opened straight from a USB stick (file://).
   ===================================================================== */
(function (global) {
  "use strict";

  const PS = global.PS = global.PS || {};

  /* ---- DOM helpers ------------------------------------------------ */
  PS.$ = (sel, root) => (root || document).querySelector(sel);
  PS.$$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  PS.el = function (tag, attrs, children) {
    const n = document.createElement(tag);
    if (attrs) for (const k in attrs) {
      const v = attrs[k];
      if (v == null || v === false) continue;
      if (k === "class") n.className = v;
      else if (k === "html") n.innerHTML = v;
      else if (k === "text") n.textContent = v;
      else if (k.startsWith("on") && typeof v === "function") n.addEventListener(k.slice(2), v);
      else n.setAttribute(k, v === true ? "" : v);
    }
    (children || []).forEach(c => c != null && n.append(c));
    return n;
  };
  PS.clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  PS.reducedMotion = !!(global.matchMedia && global.matchMedia("(prefers-reduced-motion: reduce)").matches);

  /* ---- Event bus ---------------------------------------------------- */
  const handlers = {};
  PS.on = (evt, fn) => { (handlers[evt] = handlers[evt] || []).push(fn); };
  PS.emit = (evt, data) => { (handlers[evt] || []).forEach(fn => { try { fn(data); } catch (e) { console.error(e); } }); };

  /* ---- Saved state (localStorage; survives reloads) ------------------ */
  const KEY = "ps-photosynthesis-v1";
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (e) { saved = {}; }
  const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch (e) { /* private mode: keep in memory */ } };
  PS.store = {
    get: (k, d) => (k in saved ? saved[k] : d),
    set: (k, v) => { saved[k] = v; persist(); },
    clear: () => { saved = {}; persist(); }
  };

  /* ---- Reading depth -------------------------------------------------
     explore    = the big picture, everyday words
     understand = scientific terms and the main mechanism
     master     = molecules, equations and detail
     Content marks itself with data-show="explore understand" etc.,
     or chambers read PS.depth() and pick from { explore, understand, master }. */
  PS.DEPTHS = ["explore", "understand", "master"];
  PS.DEPTH_NAMES = { explore: "Explore", understand: "Understand", master: "Master" };
  let depth = PS.store.get("depth", "understand");
  if (!PS.DEPTHS.includes(depth)) depth = "understand";
  PS.depth = () => depth;
  PS.setDepth = function (d) {
    if (!PS.DEPTHS.includes(d)) return;
    depth = d;
    PS.store.set("depth", d);
    document.body.classList.remove("depth-explore", "depth-understand", "depth-master");
    document.body.classList.add("depth-" + d);
    PS.$$("[data-depth-control] [data-depth]").forEach(b => b.setAttribute("aria-checked", String(b.dataset.depth === d)));
    PS.emit("depth", d);
  };
  /** Pick the text for the current depth from { explore, understand, master }. Falls back sensibly. */
  PS.pick = function (o) {
    if (o == null || typeof o === "string") return o || "";
    return o[depth] || (depth === "master" ? o.understand : null) || o.understand || o.explore || "";
  };

  /* ---- Progress registry ---------------------------------------------
     Each chamber registers checkpoints that are earned through real
     interaction (not by scrolling past). PS.progress.done(id) marks one. */
  const chambers = [];          // { id, num, title, summary, phase, anchor, checks: [{id, label}] }
  let done = new Set(PS.store.get("done", []));
  PS.progress = {
    registerChamber(def) { chambers.push(def); },
    chambers: () => chambers,
    isDone: id => done.has(id),
    done(id, quiet) {
      if (done.has(id)) return false;
      done.add(id);
      PS.store.set("done", Array.from(done));
      const check = chambers.flatMap(c => c.checks || []).find(c => c.id === id);
      if (check && !quiet) PS.toast(check.label);
      PS.emit("progress", id);
      return true;
    },
    chamberRatio(c) { const n = (c.checks || []).length; return n ? c.checks.filter(k => done.has(k.id)).length / n : 0; },
    overall() {
      // Each of the planned chambers is worth the same; unbuilt ones count as 0.
      if (!chambers.length) return 0;
      return chambers.reduce((s, c) => s + this.chamberRatio(c), 0) / chambers.length;
    },
    reset() { done = new Set(); PS.store.set("done", []); PS.emit("progress", null); }
  };

  /* ---- Toast (confirms a checkpoint was earned) ------------------------ */
  let toastEl, toastTimer;
  PS.toast = function (text) {
    if (!toastEl) {
      toastEl = PS.el("div", { class: "toast", role: "status", "aria-live": "polite" });
      document.body.appendChild(toastEl);
    }
    toastEl.innerHTML = "";
    toastEl.append(PS.el("i", { "aria-hidden": "true" }), PS.el("span", { text: "Discovery: " + text }));
    toastEl.classList.add("is-shown");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("is-shown"), 2600);
  };

  /* ---- Task chips ("Explore all 6 terms  3/6") ------------------------- */
  PS.task = function (el, total) {
    const count = PS.el("span", { class: "count" });
    el.append(" ", count);
    return {
      set(n) {
        count.textContent = total > 1 ? `${Math.min(n, total)}/${total}` : "";
        el.classList.toggle("is-done", n >= total);
      }
    };
  };

  /* ---- Chamber modules ------------------------------------------------- */
  const modules = [];
  PS.module = (name, init) => modules.push({ name, init });
  PS.start = function () {
    PS.setDepth(depth);
    modules.forEach(m => { try { m.init(); } catch (e) { console.error("[PS] module failed:", m.name, e); } });
    PS.emit("ready");
  };
})(window);
