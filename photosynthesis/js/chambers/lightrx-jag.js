/* =====================================================================
   Chamber 5 · 5.2 Jagendorf & Uribe's acid-bath experiment (1966),
   and 5.3 quiz.

   Model: isolated thylakoids, always in the dark. The lumen pH relaxes
   towards the buffer pH (protons diffuse through the membrane, slowly,
   and through ATP synthase). When the lumen is more acidic than the
   buffer and ADP + Pᵢ are present, ATP is made at a rate proportional
   to the gradient above a small threshold. In the control, the buffer
   stays at pH 4, so there is no gradient and no ATP.
   ===================================================================== */
(function (PS) {
  "use strict";
  const { $, $$, el } = PS;

  PS.module("lightrx-jag", function () {
    const canvas = $("#jagCanvas"), narr = $("#jagNarr"), stepsEl = $("#jagSteps"), predict = $("#jagPredict");
    const task = PS.task($("#jagTask"), 2);
    const ran = PS.store.get("jagRan", { exp: false, ctrl: false });
    const doneCount = () => (ran.exp ? 1 : 0) + (ran.ctrl ? 1 : 0);
    task.set(doneCount());

    const S = { phase: "fresh", out: 7, lumen: 7, adp: false, atp: 0, rate: 0, t: 0, guess: null };
    const made = [];          // floating ATP labels
    let W = 0, H = 0;

    /* ---- Steps ------------------------------------------------------ */
    const btn = (label, fn) => el("button", { class: "btn btn--sm", text: label, onclick: fn });
    const bSoak = btn("Soak in pH 4 buffer (dark)", () => { S.phase = "soaking"; S.out = 4; S.t = 0; render(); });
    const bExp = btn("Transfer to pH 8 + ADP + Pᵢ", () => transfer("exp", 8));
    const bCtrl = btn("Control: transfer to pH 4 + ADP + Pᵢ", () => transfer("ctrl", 4));
    const bFresh = btn("Fresh thylakoids", () => { Object.assign(S, { phase: "fresh", out: 7, lumen: 7, adp: false, atp: 0, rate: 0, t: 0 }); made.length = 0; render(); });
    const li = (n, text, ...b) => el("li", {}, [el("span", { class: "n", text: String(n) }), el("div", {}, [el("p", { html: text }), ...b])]);
    const items = [
      li(1, "Thylakoids isolated from spinach sit in a pH 7 buffer, in complete darkness.", bFresh),
      li(2, "Soak them in an acidic buffer until protons have leaked in and the lumen is at pH 4 too.", bSoak),
      li(3, "Quickly move them into a new buffer with ADP and phosphate. Run the experiment, then the control, on fresh thylakoids.", bExp, bCtrl)
    ];
    items.forEach(x => stepsEl.append(x));

    function transfer(kind, pH) {
      S.phase = kind; S.out = pH; S.adp = true; S.t = 0; S.atp = 0; made.length = 0; render();
    }
    function render() {
      const p = S.phase;
      bSoak.disabled = p !== "fresh";
      const ready = p === "soaked";
      bExp.disabled = !ready || !S.guess; bCtrl.disabled = !ready || !S.guess;
      bFresh.disabled = p === "fresh" || p === "soaking";
      items.forEach((x, i) => x.classList.toggle("is-current",
        (i === 0 && (p === "exp" || p === "ctrl") && S.t > 4) || (i === 1 && p === "fresh") || (i === 2 && p === "soaked")));
      predict.hidden = !(p === "soaked" || ((p === "exp" || p === "ctrl") && S.guess));
      narrate();
    }

    $$("#jagPredict [data-guess]").forEach(b => b.addEventListener("click", () => {
      S.guess = b.dataset.guess;
      $$("#jagPredict [data-guess]").forEach(x => x.setAttribute("aria-pressed", String(x === b)));
      render();
    }));

    let lastN = "";
    function narrate() {
      const p = S.phase, m = PS.depth() === "master";
      let n;
      if (p === "fresh") n = "<b>Start.</b> Lumen and buffer are both at pH 7: no gradient. No light reaches the tube at any point in this experiment.";
      else if (p === "soaking") n = `<b>Soaking.</b> Protons slowly leak across the membrane into the lumen. Lumen pH ${S.lumen.toFixed(1)}…`;
      else if (p === "soaked") n = S.guess
        ? "<b>Lumen at pH 4.</b> The inside is acidic, like the lumen of a working thylakoid in the light. Now transfer them: experiment first, or control first."
        : "<b>Lumen at pH 4.</b> Before you transfer them, make a prediction.";
      else if (p === "exp") n = S.rate > 0.05
        ? `<b>ATP is being made, in the dark!</b> Outside pH 8, inside pH ${S.lumen.toFixed(1)}: protons rush out through ATP synthase, down their gradient, and it turns ADP + Pᵢ into ATP.`
        : `<b>The burst is over.</b> The gradient has run down (inside pH ${S.lumen.toFixed(1)}), so ATP synthesis stopped. ATP made: ${Math.round(S.atp)}. ${S.guess === "yes" ? "Your prediction was right." : "Light is not needed directly: only the proton gradient that light normally creates."}` + (m ? " This was strong early evidence for Mitchell's chemiosmotic theory (Nobel Prize, 1978)." : "");
      else n = S.t < 3
        ? "<b>Control.</b> The thylakoids have ADP and phosphate, but the buffer is still at pH 4…"
        : `<b>No ATP.</b> Inside and outside are both at pH 4: same acidity, no gradient. So the acid itself does not make ATP; the <i>difference</i> in proton concentration does.`;
      if (n !== lastN) { narr.innerHTML = n; lastN = n; }
    }

    /* ---- Simulation -------------------------------------------------- */
    function step(dt) {
      S.t += dt;
      const p = S.phase;
      const tau = p === "soaking" ? 1.0 : 1.6;
      S.lumen += (S.out - S.lumen) * Math.min(1, dt / tau);
      if (p === "soaking" && Math.abs(S.lumen - 4) < 0.1) { S.lumen = 4; S.phase = "soaked"; render(); }
      const grad = S.adp ? Math.max(0, S.out - S.lumen - 0.4) : 0;
      S.rate = grad;
      S.atp += grad * dt * 18;
      if (Math.random() < grad * dt * 3) made.push({ x: Math.random(), t: 0 });
      for (let i = made.length - 1; i >= 0; i--) { made[i].t += dt / 2; if (made[i].t > 1) made.splice(i, 1); }
      if ((p === "exp" || p === "ctrl") && S.t > 4 && !ran[p]) {
        ran[p] = true; PS.store.set("jagRan", ran); task.set(doneCount());
        if (ran.exp && ran.ctrl) PS.progress.done("c5-jag");
        render();
      }
      if (p === "exp" || p === "ctrl") { if (S.t > 4 && S.t - dt <= 4) render(); narrate(); }
      if (p === "soaking") narrate();
    }

    const tint = pH => { const k = PS.clamp((pH - 4) / 4, 0, 1); return `rgba(${Math.round(240 - 150 * k)},${Math.round(120 + 30 * k)},${Math.round(80 + 150 * k)},`; };
    const scat = []; for (let i = 0; i < 80; i++) scat.push([((i * 61) % 100) / 100, ((i * 29 + 7) % 100) / 100]);
    const nH = pH => Math.round(PS.clamp((8.2 - pH) / 4.2, 0, 1) * 34);

    function txt(ctx, s, x, y, col, size, w, al) { ctx.fillStyle = col; ctx.font = `${w || 700} ${size}px "Segoe UI", system-ui, sans-serif`; ctx.textAlign = al || "center"; ctx.textBaseline = "middle"; ctx.fillText(s, x, y); }

    function draw(ctx, time) {
      const fs = Math.max(10, Math.min(13, W / 52));
      ctx.clearRect(0, 0, W, H);
      // buffer
      ctx.fillStyle = tint(S.out) + "0.13)"; ctx.fillRect(0, 0, W, H);
      txt(ctx, `BUFFER pH ${S.out.toFixed(0)}${S.adp ? " + ADP + Pᵢ" : ""}`, W - 14, 18, tint(S.out) + "1)", fs, 800, "right");
      for (let i = 0; i < nH(S.out); i++) {
        const [u, v] = scat[i]; const x = 10 + u * (W - 20), y = 34 + v * (H - 50);
        if (Math.abs((x - W / 2) / (W * 0.36)) ** 2 + Math.abs((y - H * 0.55) / (H * 0.26)) ** 2 < 1.25) continue;
        txt(ctx, "H⁺", x, y, "rgba(245,160,107,.6)", fs - 3, 700);
      }
      // thylakoid
      const cx = W / 2, cy = H * 0.55, rx = W * 0.34, ry = H * 0.24;
      ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.fillStyle = tint(S.lumen) + "0.22)"; ctx.fill();
      ctx.lineWidth = 9; ctx.strokeStyle = "#2c6a36"; ctx.stroke();
      ctx.lineWidth = 1; ctx.strokeStyle = "rgba(160,220,140,.5)"; ctx.stroke();
      txt(ctx, `LUMEN pH ${S.lumen.toFixed(1)}`, cx, cy + ry * 0.62, tint(S.lumen) + "1)", fs, 800);
      for (let i = 0; i < nH(S.lumen); i++) {
        const [u, v] = scat[(i * 7) % 80]; const a = u * Math.PI * 2, r = Math.sqrt(v) * 0.82;
        txt(ctx, "H⁺", cx + Math.cos(a) * rx * r, cy + Math.sin(a) * ry * r * 0.9 - 4, "rgba(245,160,107,.85)", fs - 3, 700);
      }
      // ATP synthases on the membrane, heads facing the buffer (stroma side)
      const pos = [-2.4, -1.57, -0.75, 0.75, 2.4];
      pos.forEach((a, j) => {
        const mx = cx + Math.cos(a) * rx, my = cy + Math.sin(a) * ry;
        const hx = cx + Math.cos(a) * (rx + 18), hy = cy + Math.sin(a) * (ry + 18);
        ctx.strokeStyle = "#6b5a8e"; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(mx, my); ctx.lineTo(hx, hy); ctx.stroke();
        ctx.beginPath(); ctx.arc(hx, hy, 10, 0, Math.PI * 2); ctx.fillStyle = "#8a74b6"; ctx.fill();
        const rot = time * 9 * S.rate + j;
        for (let i = 0; i < 3; i++) { const b = rot + i * 2.094; ctx.beginPath(); ctx.arc(hx + Math.cos(b) * 5, hy + Math.sin(b) * 5, 2.5, 0, Math.PI * 2); ctx.fillStyle = "#e2d8f7"; ctx.fill(); }
        if (S.rate > 0.05) { const k = (time * 1.5 + j * 0.3) % 1; txt(ctx, "H⁺", mx + (hx - mx) * k * 2.4, my + (hy - my) * k * 2.4, `rgba(245,160,107,${1 - k})`, fs - 2, 800); }
      });
      txt(ctx, "ATP synthase", cx + Math.cos(-0.75) * (rx + 34), cy + Math.sin(-0.75) * (ry + 34) - 8, "#cdbdf0", fs - 2, 700, "left");
      // ATP produced
      made.forEach(m => txt(ctx, "ATP", 30 + m.x * (W - 60), H * 0.2 - m.t * H * 0.1, `rgba(245,192,78,${1 - m.t})`, fs, 800));
      // meter
      const mw = Math.min(180, W * 0.3);
      txt(ctx, "ATP made", W - 14 - mw, H - 16, "#f5c04e", fs - 1, 800, "left");
      ctx.fillStyle = "rgba(255,255,255,.08)"; ctx.fillRect(W - 14 - mw + 68, H - 22, mw - 68, 12);
      ctx.fillStyle = "#f5c04e"; ctx.fillRect(W - 14 - mw + 68, H - 22, (mw - 68) * PS.clamp(S.atp / 100, 0, 1), 12);
      txt(ctx, "Dark", 14, H - 16, "rgba(255,255,255,.45)", fs - 2, 700, "left");
    }

    PS.canvasView(canvas, { animate: true, draw(ctx, w, h, dt, t) { W = w; H = h; if (dt) step(dt); draw(ctx, t); } });
    PS.on("depth", () => { lastN = ""; narrate(); });
    render();

    /* ---- 5.3 Quiz ------------------------------------------------------ */
    PS.quiz({ root: $("#quiz5"), task: $("#quiz5Task"), checkId: "c5-quiz", storeKey: "quiz5Answered", questions: [
      { q: "Where do the electrons that end up in NADPH come from in the first place?",
        o: ["Water, split at photosystem II", "Carbon dioxide", "Chlorophyll, which is used up and must be replaced", "Glucose made earlier"], a: 0,
        why: "PSII replaces its lost electrons by splitting water: 2 H₂O → O₂ + 4 H⁺ + 4 e⁻. That is also where the released oxygen comes from." },
      { q: "If only photosystem II is lit, what happens to the electron transport chain?",
        o: ["The carriers between the photosystems fill up with electrons, so flow (and O₂ release) stops", "It runs normally but more slowly", "NADPH is made but no ATP", "Photosystem II passes electrons straight to NADP⁺"], a: 0,
        why: "Nothing removes electrons from plastocyanin without PSI, so plastoquinone and plastocyanin become fully reduced and PSII has nowhere to send its electrons." },
      { q: "What directly drives ATP synthase in the thylakoid membrane?",
        o: ["Protons flowing from the lumen back to the stroma, down their concentration gradient", "Light absorbed by ATP synthase itself", "Electrons passing through it from PSI", "Oxygen leaving the chloroplast"], a: 0,
        why: "Jagendorf's acid bath showed it: a proton gradient alone makes ATP, even in the dark. Light normally creates that gradient." },
      { q: "Why do chloroplasts also run cyclic electron flow around photosystem I?",
        o: ["Linear flow makes too little ATP per NADPH for the Calvin cycle, which needs 3 ATP for every 2 NADPH", "To make more oxygen", "To make more NADPH than ATP", "Because photosystem II cannot work in bright light"], a: 0,
        why: "Linear flow gives about 1.3 ATP per NADPH. Cyclic flow pumps extra protons without reducing NADP⁺, topping up ATP to the 1.5 the Calvin cycle needs." }
    ] });
  });
})(window.PS);
