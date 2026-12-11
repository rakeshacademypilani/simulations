/* =====================================================================
   Chamber 1 · 1.3 Two linked stages (a small working model)

   State: ATP and NADPH pools (0–1). ADP+Pi and NADP⁺ are what is left.
   - Light-dependent reactions run only with light, and only while there is
     NADP⁺ (and ADP) to accept their products.
   - The Calvin cycle runs only with CO₂, and only while there is ATP and
     NADPH; it uses 3 ATP : 2 NADPH per CO₂ fixed.
   So: light off → light reactions stop at once, Calvin cycle runs on briefly
   on stored ATP/NADPH, then stops. CO₂ off → Calvin stops, ATP/NADPH pile
   up, NADP⁺ runs out and the light reactions (and O₂ release) slow down.
   ===================================================================== */
(function (PS) {
  "use strict";
  const { $ } = PS;

  PS.module("intro-stages", function () {
    const canvas = $("#stageCanvas"), ctx = canvas.getContext("2d");
    const swLight = $("#swLight"), swCO2 = $("#swCO2");
    const darkTask = PS.task($("#darkTask"), 1), co2Task = PS.task($("#co2Task"), 1);
    darkTask.set(PS.progress.isDone("c1-dark") ? 1 : 0);
    co2Task.set(PS.progress.isDone("c1-noco2") ? 1 : 0);

    // start in the steady state of "both stages running"
    const S = { light: true, co2: true, atp: 0.5, nadph: 0.5, lr: 1, cc: 1, o2: 0, g3p: 0, o2acc: 0, g3acc: 0, lightOffAt: null };
    const tokens = [];            // moving molecules
    const bubbles = [];           // O₂ bubbles leaving
    let W = 0, H = 0, dpr = 1, time = 0, visible = true;

    function toggle(btn, key) {
      btn.addEventListener("click", () => {
        S[key] = !S[key];
        btn.setAttribute("aria-checked", String(S[key]));
        if (key === "light") S.lightOffAt = S.light ? null : time;
        narrate(true);
      });
    }
    toggle(swLight, "light"); toggle(swCO2, "co2");

    /* ---- Model step ---------------------------------------------------- */
    function step(dt) {
      const nadp = 1 - S.nadph, adp = 1 - S.atp;
      const lr = S.light ? PS.clamp(Math.min(nadp, adp) * 2.2, 0, 1) : 0;          // limited by acceptors
      const cc = S.co2 ? PS.clamp(Math.min(S.atp, S.nadph) * 3.2, 0, 1) : 0;         // limited by ATP/NADPH
      // Pools are scaled to the 3 ATP : 2 NADPH that the Calvin cycle uses per CO₂,
      // so both rise and fall together. Slow enough to watch the after-effects.
      const k = 0.16;
      S.nadph += (lr * 1.1 - cc) * k * dt;
      S.atp += (lr * 1.1 - cc) * k * dt;
      S.nadph = PS.clamp(S.nadph, 0, 1); S.atp = PS.clamp(S.atp, 0, 1);
      // smooth the displayed rates
      S.lr += (lr - S.lr) * Math.min(1, dt * 6);
      S.cc += (cc - S.cc) * Math.min(1, dt * 6);
      S.o2acc += S.lr * dt * 2.4; while (S.o2acc >= 1) { S.o2acc -= 1; S.o2++; spawnBubble(); }
      S.g3acc += S.cc * dt * 0.8; while (S.g3acc >= 1) { S.g3acc -= 1; S.g3p++; spawn("g3p"); }
      // carriers moving between the stages, in proportion to the rates
      if (Math.random() < S.lr * dt * 1.8) spawn(Math.random() < 0.6 ? "atp" : "nadph");
      if (Math.random() < S.cc * dt * 1.8) spawn(Math.random() < 0.6 ? "adp" : "nadp");
      if (S.light && Math.random() < S.lr * dt * 2.5) spawn("h2o");
      if (S.co2 && Math.random() < (0.25 + S.cc) * dt * 1.6) spawn("co2");
      // checkpoints, earned by watching the outcome
      if (!S.light && S.cc < 0.04 && S.lightOffAt !== null && time - S.lightOffAt > 1) { if (PS.progress.done("c1-dark")) darkTask.set(1); }
      if (!S.co2 && S.light && S.lr < 0.1) { if (PS.progress.done("c1-noco2")) co2Task.set(1); }
    }

    /* ---- Layout (fractions of the canvas) -------------------------------- */
    const L = () => {
      if (W < 520) {
        // narrow screens: light reactions on top, Calvin cycle below, carriers move down and back up
        const thy = { x: W * 0.06, y: H * 0.12, w: W * 0.88, h: H * 0.22 };
        const r = Math.min(W * 0.17, H * 0.12);
        const str = { cx: W * 0.5, cy: H * 0.8, r };
        const top = thy.y + thy.h + 22, bot = str.cy - r - 38;
        return { vert: true, thy, str, top, bot, lanes: {
          atp: [W * 0.16, top, W * 0.16, bot], nadph: [W * 0.33, top, W * 0.33, bot],
          adp: [W * 0.67, bot, W * 0.67, top], nadp: [W * 0.85, bot, W * 0.85, top] } };
      }
      const thy = { x: W * 0.04, y: H * 0.2, w: W * 0.31, h: H * 0.6 };
      const r = Math.min(W * 0.13, H * 0.27);
      const str = { cx: W * 0.97 - r - 26, cy: H * 0.5, r };
      const gapL = thy.x + thy.w + 34, gapR = str.cx - r - 60;
      const laneTop = H * 0.4, laneBot = H * 0.6;
      return { thy, str, laneTop, laneBot, gapL, gapR, lanes: {
        atp: [gapL, laneTop - 12, gapR, laneTop - 12], nadph: [gapL, laneTop + 12, gapR, laneTop + 12],
        adp: [gapR, laneBot - 12, gapL, laneBot - 12], nadp: [gapR, laneBot + 12, gapL, laneBot + 12] } };
    };

    function spawn(kind) {
      const l = L();
      const t = { kind, t: 0 };
      const carrier = kind === "atp" || kind === "nadph" || kind === "adp" || kind === "nadp";
      // carriers travel at a steady speed in their own lane, spaced so labels never overlap
      if (carrier) { if (tokens.some(k => k.kind === kind && k.t < 0.9)) return; t.linear = true; }
      if (carrier) { [t.x0, t.y0, t.x1, t.y1] = l.lanes[kind]; t.dur = 2; }
      else if (kind === "h2o" && l.vert) { t.x0 = -20; t.y0 = l.thy.y + l.thy.h * 0.82; t.x1 = l.thy.x + l.thy.w * 0.22; t.y1 = t.y0; t.dur = 1.4; }
      else if (kind === "h2o") { t.x0 = l.thy.x + l.thy.w * (0.2 + Math.random() * 0.4); t.y0 = H + 10; t.x1 = t.x0 + 8; t.y1 = l.thy.y + l.thy.h * 0.62; t.dur = 1.4; }
      else if (kind === "co2") { t.x0 = W + 10; t.y0 = l.vert ? l.str.cy - l.str.r - 14 : H * 0.08; t.x1 = l.str.cx + l.str.r * 0.6; t.y1 = l.str.cy - l.str.r * 0.75; t.dur = 1.5; }
      else if (kind === "g3p") { t.x0 = l.str.cx + l.str.r * 0.55; t.y0 = l.str.cy + l.str.r * 0.8; t.x1 = W + 20; t.y1 = H * 0.96; t.dur = 1.8; }
      if (tokens.length < 80) tokens.push(t);
    }
    function spawnBubble() {
      const l = L();
      if (bubbles.length < 40) bubbles.push({ x: l.thy.x + l.thy.w * (0.15 + Math.random() * 0.7), y: l.thy.y + l.thy.h * 0.3, vy: 26 + Math.random() * 18, r: 3 + Math.random() * 3, wob: Math.random() * 6 });
    }

    /* ---- Drawing ---------------------------------------------------------- */
    const COL = { light: "#f5c04e", calvin: "#84c866", atp: "#f5c04e", nadph: "#52d2da", dim: "rgba(205,216,208,.55)", text: "#e8eee9", muted: "#a8b8ad" };
    function roundRect(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
    function label(txt, x, y, color, size, align, weight) { ctx.fillStyle = color; ctx.font = `${weight || 600} ${size}px "Segoe UI", system-ui, sans-serif`; ctx.textAlign = align || "center"; ctx.textBaseline = "middle"; ctx.fillText(txt, x, y); }
    function molecule(kind, x, y, a) {
      ctx.globalAlpha = a;
      const fs = Math.max(10, Math.min(13, W / 60));
      const map = { atp: ["ATP", COL.atp, "#1b1404"], nadph: ["NADPH", COL.nadph, "#04191b"], adp: ["ADP+Pᵢ", "rgba(245,192,78,.22)", COL.atp], nadp: ["NADP⁺", "rgba(82,210,218,.2)", COL.nadph], h2o: ["H₂O", "rgba(143,183,255,.2)", "#bcd3ff"], co2: ["CO₂", "rgba(232,238,233,.14)", COL.text], g3p: ["G3P", "rgba(132,200,102,.25)", "#c8ecb4"] };
      const [t, bg, fg] = map[kind];
      ctx.font = `700 ${fs}px "Segoe UI", system-ui, sans-serif`;
      const w = ctx.measureText(t).width + 14, h = fs + 9;
      roundRect(x - w / 2, y - h / 2, w, h, h / 2); ctx.fillStyle = bg; ctx.fill();
      if (kind === "adp" || kind === "nadp" || kind === "h2o" || kind === "co2" || kind === "g3p") { ctx.strokeStyle = fg; ctx.lineWidth = 1; ctx.globalAlpha = a * 0.6; ctx.stroke(); ctx.globalAlpha = a; }
      label(t, x, y + 0.5, fg, fs, "center", 700);
      ctx.globalAlpha = 1;
    }

    function draw() {
      const l = L();
      ctx.clearRect(0, 0, W, H);
      const fs = Math.max(10, Math.min(13, W / 58));

      /* Light beams */
      if (S.light) {
        const g = ctx.createLinearGradient(0, 0, l.thy.x + l.thy.w, l.thy.y + l.thy.h);
        g.addColorStop(0, "rgba(255,220,133,.32)"); g.addColorStop(1, "rgba(255,220,133,0)");
        ctx.fillStyle = g;
        for (let i = 0; i < 4; i++) {
          const off = i * l.thy.w * 0.22 + Math.sin(time * 0.8 + i) * 4;
          ctx.beginPath(); ctx.moveTo(off - 40, -10); ctx.lineTo(off + 10, -10); ctx.lineTo(l.thy.x + l.thy.w * (0.3 + i * 0.18) + 10, l.thy.y + l.thy.h * 0.5); ctx.lineTo(l.thy.x + l.thy.w * (0.3 + i * 0.18) - 14, l.thy.y + l.thy.h * 0.5); ctx.closePath(); ctx.fill();
        }
      }

      /* Thylakoid: stage panel with a membrane and two photosystems */
      const t = l.thy;
      roundRect(t.x, t.y, t.w, t.h, 18);
      ctx.fillStyle = "rgba(245,192,78,.05)"; ctx.fill();
      ctx.strokeStyle = `rgba(245,192,78,${0.25 + S.lr * 0.5})`; ctx.lineWidth = 1.5; ctx.stroke();
      label("LIGHT-DEPENDENT REACTIONS", t.x + t.w / 2, t.y + 18, COL.light, fs - 1, "center", 700);
      label("thylakoid membranes", t.x + t.w / 2, t.y + 18 + fs + 2, COL.muted, fs - 1, "center", 500);
      const my = t.y + t.h * 0.55;
      ctx.fillStyle = "rgba(47,154,70,.55)"; ctx.fillRect(t.x + 14, my - 7, t.w - 28, 14);
      ctx.fillStyle = "rgba(10,20,14,.9)"; ctx.fillRect(t.x + 14, my - 2, t.w - 28, 4);
      [0.3, 0.68].forEach((f, i) => {
        const px = t.x + t.w * f, glow = S.lr * (0.6 + 0.4 * Math.sin(time * 6 + i * 2));
        ctx.beginPath(); ctx.ellipse(px, my, 22, 18, 0, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(63,139,56,.95)`; ctx.fill();
        ctx.strokeStyle = `rgba(255,220,133,${0.2 + glow * 0.8})`; ctx.lineWidth = 2 + glow * 2; ctx.stroke();
        label(i ? "PSI" : "PSII", px, my, "#e8f7e0", fs - 2, "center", 700);
      });
      label("H₂O → O₂", t.x + t.w * 0.3, t.y + t.h * 0.82, "#bcd3ff", fs - 1, "center", 600);

      /* Stroma: Calvin cycle ring */
      const s = l.str;
      ctx.beginPath(); ctx.arc(s.cx, s.cy, s.r + 26, 0, Math.PI * 2); ctx.fillStyle = "rgba(132,200,102,.05)"; ctx.fill();
      ctx.strokeStyle = `rgba(132,200,102,${0.2 + S.cc * 0.55})`; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.beginPath(); ctx.arc(s.cx, s.cy, s.r, 0, Math.PI * 2); ctx.strokeStyle = "rgba(132,200,102,.35)"; ctx.lineWidth = 6; ctx.stroke();
      const spin = time * 1.6 * S.cc;
      for (let i = 0; i < 3; i++) {
        const a = spin + i * (Math.PI * 2 / 3);
        ctx.beginPath(); ctx.arc(s.cx, s.cy, s.r, a, a + 0.9); ctx.strokeStyle = COL.calvin; ctx.lineWidth = 6; ctx.lineCap = "round"; ctx.stroke();
        const hx = s.cx + Math.cos(a + 0.9) * s.r, hy = s.cy + Math.sin(a + 0.9) * s.r, d = a + 0.9 + Math.PI / 2;
        ctx.beginPath(); ctx.moveTo(hx + Math.cos(d) * 9, hy + Math.sin(d) * 9); ctx.lineTo(hx + Math.cos(d + 2.4) * 8, hy + Math.sin(d + 2.4) * 8); ctx.lineTo(hx + Math.cos(d - 2.4) * 8, hy + Math.sin(d - 2.4) * 8); ctx.closePath(); ctx.fillStyle = COL.calvin; ctx.fill();
      }
      label("CALVIN CYCLE", s.cx, s.cy - 8, COL.calvin, fs - 1, "center", 700);
      label("in the stroma", s.cx, s.cy + 10, COL.muted, fs - 1, "center", 500);

      /* Lanes between the stages */
      ctx.setLineDash([4, 6]); ctx.lineWidth = 1; ctx.strokeStyle = "rgba(220,240,226,.18)";
      ctx.beginPath();
      Object.values(l.lanes).forEach(([x0, y0, x1, y1]) => { ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); });
      ctx.stroke(); ctx.setLineDash([]);
      if (l.vert) {
        const my = (l.top + l.bot) / 2;
        label("carriers ↓", W * 0.5, my - 9, COL.muted, fs - 2, "center", 600);
        label("↑ return", W * 0.5, my + 9, COL.muted, fs - 2, "center", 600);
      } else {
        const mid = (l.gapL + l.gapR) / 2;
        label("energy carriers →", mid, l.laneTop - 34, COL.muted, fs - 2, "center", 600);
        label("← used carriers return", mid, l.laneBot + 34, COL.muted, fs - 2, "center", 600);
      }

      /* O₂ bubbles */
      bubbles.forEach(b => { ctx.beginPath(); ctx.arc(b.x + Math.sin(time * 3 + b.wob) * 2, b.y, b.r, 0, Math.PI * 2); ctx.strokeStyle = "rgba(147,236,240,.8)"; ctx.lineWidth = 1.3; ctx.stroke(); });
      if (bubbles.length) label("O₂", t.x + t.w - 22, t.y - 8 > 10 ? t.y - 8 : 12, "#93ecf0", fs, "center", 700);

      /* Moving molecules */
      tokens.forEach(k => {
        const p = k.t / k.dur, e = k.linear ? p : p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
        const x = k.x0 + (k.x1 - k.x0) * e, y = k.y0 + (k.y1 - k.y0) * e;
        molecule(k.kind, x, y, Math.min(1, Math.min(p, 1 - p) * 8));
      });

      /* Static captions */
      label(S.co2 ? "CO₂ in" : "no CO₂", W - 10, l.vert ? l.str.cy - l.str.r - 30 : 14, S.co2 ? COL.text : COL.muted, fs - 1, "right", 700);
      label("sugar out", W - 10, H - 12, "#c8ecb4", fs - 1, "right", 600);
    }

    /* ---- Readouts + narration ---------------------------------------------- */
    const g = id => $("#" + id);
    const pct = x => Math.round(x * 100) + "%";
    let lastN = "";
    function readouts() {
      g("gATP").style.width = pct(S.atp); g("vATP").textContent = pct(S.atp);
      g("gNADPH").style.width = pct(S.nadph); g("vNADPH").textContent = pct(S.nadph);
      g("gLR").style.width = pct(S.lr); g("vLR").textContent = pct(S.lr);
      g("gCC").style.width = pct(S.cc); g("vCC").textContent = pct(S.cc);
      g("cO2").textContent = S.o2; g("cG3P").textContent = S.g3p;
      narrate(false);
    }
    function narrate() {
      let n;
      const master = PS.depth() === "master";
      if (S.light && S.co2) n = "<b>Both stages are running.</b> The light-dependent reactions make ATP and NADPH; the Calvin cycle uses them as fast as they are made to fix CO₂ into sugar. ADP and NADP⁺ flow back to be reused." + (master ? " Each CO₂ fixed uses 3 ATP and 2 NADPH." : "");
      else if (!S.light && S.co2 && S.cc > 0.04) n = "<b>Light off.</b> The light-dependent reactions stop at once: no more oxygen. Watch the Calvin cycle: it keeps going for a few moments, using up the ATP and NADPH already made…";
      else if (!S.light && S.co2) n = "<b>…and now the Calvin cycle has stopped too.</b> It does not use light directly, but it depends completely on the ATP and NADPH from the light-dependent reactions. That is why the old name “dark reactions” is misleading: in the dark it soon stops.";
      else if (S.light && !S.co2 && S.lr > 0.15) n = "<b>No CO₂.</b> The Calvin cycle stops, because it has no carbon to fix. ATP and NADPH start to pile up…";
      else if (S.light && !S.co2) n = "<b>The light reactions have slowed down too.</b> With nothing using ATP and NADPH, there is no NADP⁺ left to collect electrons and no ADP to make into ATP, so electron flow, and oxygen release, almost stop. Each stage needs the other.";
      else n = "<b>No light and no CO₂:</b> neither stage can run. Switch them back on.";
      if (n !== lastN) { $("#narration").innerHTML = n; lastN = n; }
    }

    /* ---- Loop ---------------------------------------------------------------- */
    function size() {
      const r = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = r.width; H = r.height;
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    let last = 0, ro;
    function frame(now) {
      if (!visible || document.hidden) { running = false; return; }
      const dt = Math.min(0.05, (now - (last || now)) / 1000); last = now; time += dt;
      step(dt);
      tokens.forEach(k => { k.t += dt; }); for (let i = tokens.length - 1; i >= 0; i--) if (tokens[i].t >= tokens[i].dur) tokens.splice(i, 1);
      bubbles.forEach(b => { b.y -= b.vy * dt; }); for (let i = bubbles.length - 1; i >= 0; i--) if (bubbles[i].y < -10) bubbles.splice(i, 1);
      draw(); readouts();
      requestAnimationFrame(frame);
    }
    let running = false;
    function run() { if (!running && visible && !document.hidden) { running = true; last = 0; requestAnimationFrame(frame); } }
    if ("ResizeObserver" in window) { ro = new ResizeObserver(() => { size(); draw(); }); ro.observe(canvas); } else window.addEventListener("resize", size);
    size();
    if ("IntersectionObserver" in window) new IntersectionObserver(es => { visible = es[0].isIntersecting; run(); }).observe(canvas);
    document.addEventListener("visibilitychange", run);
    PS.on("depth", () => { lastN = ""; narrate(); });
    readouts(); draw(); run();
  });
})(window.PS);
