/* =====================================================================
   Navigation system
   - header state + "where am I" label
   - reading-progress line
   - section rail (built from every [data-rail] element) with scroll spy
   - journey panel (chambers, checkpoints, depth, reset)
   - progress ring
   - reveal-on-scroll, roadmap cards, photo figures and credits
   ===================================================================== */
(function (PS) {
  "use strict";
  const { $, $$, el } = PS;

  /* ---- Photo figure helper (used by every chamber) ------------------ */
  PS.photo = function (key, opts) {
    opts = opts || {};
    const m = PS.MEDIA[key];
    const img = el("img", { src: m.src, alt: m.alt, loading: opts.eager ? "eager" : "lazy", decoding: "async", draggable: "false" });
    const fig = el("figure", { class: "photo " + (opts.class || ""), "data-alt": m.alt }, [img]);
    img.addEventListener("error", () => { fig.classList.add("is-missing"); img.remove(); });
    if (opts.caption !== false) {
      fig.append(el("figcaption", {}, [opts.caption ? el("span", { html: opts.caption }) : null, el("span", { class: "credit", text: m.credit })]));
    }
    return fig;
  };

  PS.module("nav", function () {
    const topbar = $("#topbar");
    const whereEl = $("#where");
    const bar = $(".read-progress i");
    const railEl = $("#rail");

    /* Depth controls: any [data-depth-control] group */
    $$("[data-depth-control]").forEach(group => {
      group.addEventListener("click", e => {
        const b = e.target.closest("[data-depth]");
        if (b) PS.setDepth(b.dataset.depth);
      });
      group.addEventListener("keydown", e => {
        if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
        const i = PS.DEPTHS.indexOf(PS.depth()) + (e.key === "ArrowRight" ? 1 : -1);
        const d = PS.DEPTHS[(i + 3) % 3];
        PS.setDepth(d);
        const b = group.querySelector(`[data-depth="${d}"]`); if (b) b.focus();
        e.preventDefault();
      });
    });
    PS.setDepth(PS.depth());

    /* Section rail + scroll spy */
    const targets = $$("[data-rail]");
    const railLinks = targets.map(t => {
      const a = el("a", { href: "#" + t.id, "aria-label": t.dataset.rail }, [el("span", { text: t.dataset.rail })]);
      railEl.appendChild(a);
      return a;
    });
    let current = null;
    let ringAnchor = null, ringReady = false;     // the chamber the learner is reading (drives the ring)
    function setCurrent(i) {
      if (i === current) return;
      current = i;
      railLinks.forEach((a, k) => { a.classList.toggle("is-active", k === i); a.classList.toggle("is-done", k < i); if (k === i) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current"); });
      const t = targets[i];
      const ch = t.closest("[data-chamber-title]");
      if (ch && "#" + ch.id !== ringAnchor) { ringAnchor = "#" + ch.id; if (ringReady) renderRing(); }
      whereEl.innerHTML = "";
      if (ch && t !== ch) whereEl.append(el("span", { text: ch.dataset.chamberTitle + " · " }), el("b", { text: t.dataset.rail }));
      else whereEl.append(el("b", { text: t.dataset.rail }));
    }

    /* Scroll handling (one rAF per frame at most) */
    let ticking = false;
    function onScroll() {
      ticking = false;
      const y = window.scrollY, h = document.documentElement.scrollHeight - innerHeight;
      topbar.classList.toggle("is-scrolled", y > 8);
      bar.style.transform = `scaleX(${h > 0 ? PS.clamp(y / h, 0, 1) : 0})`;
      const line = innerHeight * 0.38;
      let idx = 0;
      targets.forEach((t, i) => { if (t.getBoundingClientRect().top <= line) idx = i; });
      setCurrent(idx);
    }
    window.addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
    window.addEventListener("resize", onScroll);
    onScroll();

    /* Reveal on scroll */
    const io = "IntersectionObserver" in window && !PS.reducedMotion ? new IntersectionObserver(entries => {
      entries.forEach(en => { if (en.isIntersecting) { en.target.classList.add("is-in"); io.unobserve(en.target); } });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 }) : null;
    $$(".reveal").forEach(n => io ? io.observe(n) : n.classList.add("is-in"));

    /* Journey panel */
    const journey = $("#journey");
    const openBtns = $$("[data-journey-open]");
    const list = $("#journeyList");
    let lastFocus = null;
    function renderJourney() {
      list.innerHTML = "";
      PS.progress.chambers().forEach(c => {
        const open = !!c.anchor;
        const ratio = PS.progress.chamberRatio(c);
        const body = el("div", {}, [
          el("b", { text: c.title }),
          el("small", { text: open ? c.summary : `Coming in phase ${c.phase} · ${c.summary}` })
        ]);
        if (open) {
          body.append(el("div", { class: "bar", "aria-hidden": "true" }, [el("i", { style: `width:${Math.round(ratio * 100)}%` })]));
          const checks = el("ul", { class: "checks" });
          (c.checks || []).forEach(k => checks.append(el("li", { class: PS.progress.isDone(k.id) ? "done" : "", text: k.label })));
          body.append(checks);
        }
        const item = el(open ? "a" : "div", { class: "journey-item " + (open ? "is-open" : "is-locked"), href: open ? c.anchor : null }, [el("span", { class: "n", text: c.num }), body]);
        if (open) item.addEventListener("click", () => closeJourney(false));
        list.append(el("li", {}, [item]));
      });
      const pct = Math.round(PS.progress.overall() * 100);
      $("#journeyPct").textContent = `${pct}% of the full journey`;
    }
    function openJourney() {
      lastFocus = document.activeElement;
      renderJourney();
      journey.hidden = false;
      openBtns.forEach(b => b.setAttribute("aria-expanded", "true"));
      document.body.style.overflow = "hidden";
      $("#journeyClose").focus();
    }
    function closeJourney(restore) {
      journey.hidden = true;
      openBtns.forEach(b => b.setAttribute("aria-expanded", "false"));
      document.body.style.overflow = "";
      if (restore !== false && lastFocus) lastFocus.focus({ preventScroll: true });
    }
    openBtns.forEach(b => b.addEventListener("click", openJourney));
    $("#journeyClose").addEventListener("click", () => closeJourney());
    $(".journey-backdrop").addEventListener("click", () => closeJourney());
    document.addEventListener("keydown", e => {
      if (journey.hidden) return;
      if (e.key === "Escape") closeJourney();
      if (e.key === "Tab") {   // keep focus inside the panel
        const f = $$("a[href], button:not([disabled])", journey).filter(n => n.offsetParent);
        if (!f.length) return;
        if (e.shiftKey && document.activeElement === f[0]) { f[f.length - 1].focus(); e.preventDefault(); }
        else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { f[0].focus(); e.preventDefault(); }
      }
    });
    $("#journeyReset").addEventListener("click", () => {
      if (confirm("Clear all your discoveries and start the journey again?")) { PS.progress.reset(); location.reload(); }
    });

    /* Progress ring: shows progress through the chamber the learner is
       reading (the first chamber before they reach one); the panel shows
       the whole journey. */
    const ring = $("#ringFill"), pctEl = $("#ringPct");
    const R = 13, CIRC = 2 * Math.PI * R;
    ring.style.strokeDasharray = CIRC.toFixed(2);
    function renderRing() {
      const all = PS.progress.chambers();
      const c = all.find(x => x.anchor && x.anchor === ringAnchor) || all.find(x => x.anchor);
      const r = c ? PS.progress.chamberRatio(c) : 0;
      ring.style.strokeDashoffset = (CIRC * (1 - r)).toFixed(2);
      pctEl.textContent = Math.round(r * 100) + "%";
      if (c) $("#journeyBtn").setAttribute("aria-label", `Journey map. Chamber ${c.num}, ${c.title}, is ${Math.round(r * 100)}% explored.`);
      if (!journey.hidden) renderJourney();
    }
    PS.on("progress", renderRing);
    ringReady = true;
    renderRing();

    /* Journey-ahead cards */
    const road = $("#roadmap");
    if (road) PS.progress.chambers().filter(c => !c.anchor).forEach(c => {
      road.append(el("article", { class: "road-card reveal is-in" }, [
        el("span", { class: "n", text: String(c.num).padStart(2, "0") }),
        el("h3", { text: c.title }),
        el("p", { text: c.summary }),
        el("div", { class: "tags" }, [el("span", { class: "tag tag--soon", text: "Phase " + c.phase })].concat((c.tags || []).map(t => el("span", { class: "tag tag--sci", text: t }))))
      ]));
    });

    /* Photo credits in the footer */
    const credits = $("#credits");
    Object.keys(PS.MEDIA).forEach(k => {
      const m = PS.MEDIA[k];
      credits.append(el("li", {}, [el("a", { href: m.url, target: "_blank", rel: "noopener", text: m.credit })]));
    });
  });
})(window.PS);
