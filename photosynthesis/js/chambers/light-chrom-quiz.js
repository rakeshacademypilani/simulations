/* =====================================================================
   Chamber 2 · 2.3 Paper chromatography of a leaf extract, and 2.4 quiz.
   The solvent front rises by capillarity (distance ∝ √time); each pigment
   travels a fixed fraction of the solvent's distance (its Rf). The learner
   measures each band: Rf = distance moved by pigment ÷ distance moved by solvent.
   ===================================================================== */
(function (PS) {
  "use strict";
  const { $, el } = PS;

  const FRONT_MM = 80;          // solvent front above the origin line at the end of the run
  const PIGMENTS = [
    { id: "car", name: "Carotene", look: "orange-yellow", col: "#ef9d2e", rf: 0.95,
      text: {
        explore: "An orange pigment, the same one that colours carrots. It travels the furthest.",
        understand: "β-carotene, an orange carotenoid. It dissolves very well in this solvent and is hardly held back by the paper, so it moves almost as far as the solvent itself.",
        master: "β-carotene (C₄₀H₅₆) is a hydrocarbon with no oxygen atoms. It is the least polar pigment, so it stays in the non-polar mobile phase and is barely adsorbed by the cellulose."
      } },
    { id: "xan", name: "Xanthophyll", look: "yellow", col: "#e2cd38", rf: 0.75,
      text: {
        explore: "A yellow pigment. Like carotene it helps catch light and protects the leaf from too much light.",
        understand: "Xanthophylls (such as lutein) are yellow carotenoids. They contain oxygen atoms, so they are held back by the paper a little more than carotene.",
        master: "Xanthophylls are oxygenated carotenoids (lutein has two –OH groups). The extra polar groups increase adsorption to the paper, so their Rf is lower than carotene's."
      } },
    { id: "chla", name: "Chlorophyll a", look: "blue-green", col: "#2a8a68", rf: 0.60,
      text: {
        explore: "The main green pigment. It is blue-green, and it is the one that does the most important job.",
        understand: "Chlorophyll a is the main photosynthetic pigment: the reaction centres of both photosystems contain it. It is blue-green.",
        master: "Chlorophyll a (C₅₅H₇₂O₅N₄Mg) has a porphyrin ring with a central Mg²⁺ and a long phytol tail. It forms the special pairs P680 and P700 in the reaction centres."
      } },
    { id: "chlb", name: "Chlorophyll b", look: "yellow-green", col: "#93ad36", rf: 0.45,
      text: {
        explore: "A yellow-green helper pigment. It catches some colours that chlorophyll a misses.",
        understand: "Chlorophyll b is an accessory pigment. It absorbs light that chlorophyll a absorbs poorly and passes the energy on. It moves the shortest distance.",
        master: "Chlorophyll b differs from chlorophyll a only by a –CHO (aldehyde) group in place of a –CH₃ group. This makes it more polar, so it is held back most by the paper and has the lowest Rf."
      } }
  ];

  PS.module("light-chrom", function () {
    const canvas = $("#chromCanvas"), runBtn = $("#chromRun"), resetBtn = $("#chromReset"), list = $("#chromBands"), read = $("#chromRead");
    const task = PS.task($("#chromTask"), PIGMENTS.length);
    const measured = new Set(PS.store.get("chromMeasured", []));
    task.set(measured.size);
    let state = "blank", run = 0, sel = null, W = 0, H = 0;

    const geo = () => {
      const ph = H * 0.84, pw = Math.min(W * 0.24, 130);
      const px = W * 0.38 - pw / 2, py = H * 0.06;
      const mm = ph / 110;
      return { px, py, pw, ph, mm, origin: py + ph - 15 * mm, pool: py + ph - 7 * mm };
    };
    const frontMM = () => FRONT_MM * Math.sqrt(run);

    function draw(ctx, dt) {
      if (state === "running") {
        run = Math.min(1, run + dt / (PS.reducedMotion ? 2 : 7));
        if (run >= 1) finish();
      }
      const g = geo();
      ctx.clearRect(0, 0, W, H);
      // glass tank
      const tx = g.px - 34, tw = g.pw + 68, ty = g.py + 30, th = H - ty - 8;
      ctx.strokeStyle = "rgba(200,230,240,.35)"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(tx, ty + th); ctx.lineTo(tx + tw, ty + th); ctx.lineTo(tx + tw, ty); ctx.stroke();
      ctx.fillStyle = "rgba(200,230,240,.04)"; ctx.fillRect(tx, ty, tw, th);
      if (state !== "blank" && state !== "spotted") { ctx.fillStyle = "rgba(160,200,230,.22)"; ctx.fillRect(tx + 2, g.pool, tw - 4, ty + th - g.pool - 1); }
      // paper
      ctx.fillStyle = "#efece2"; ctx.fillRect(g.px, g.py, g.pw, g.ph);
      // wet paper below the front
      if (run > 0) { const fy = g.origin - frontMM() * g.mm; ctx.fillStyle = "rgba(150,170,180,.18)"; ctx.fillRect(g.px, fy, g.pw, g.py + g.ph - fy); }
      // pencil origin line
      ctx.strokeStyle = "rgba(60,60,60,.55)"; ctx.lineWidth = 1; ctx.setLineDash([3, 3]);
      ctx.beginPath(); ctx.moveTo(g.px + 6, g.origin); ctx.lineTo(g.px + g.pw - 6, g.origin); ctx.stroke(); ctx.setLineDash([]);
      // pigments (multiply so overlapping bands mix, as on real paper)
      if (state !== "blank") {
        ctx.save(); ctx.globalCompositeOperation = "multiply";
        PIGMENTS.forEach(p => {
          const d = p.rf * frontMM() * g.mm, y = g.origin - d;
          // a spot that spreads sideways into a band as it travels (diffusion), never wider than the strip
          const k = Math.min(1, d / (12 * g.mm));
          const spread = 2.5 + d * 0.035, wide = 6 + k * (g.pw * 0.36 - 6);
          ctx.fillStyle = p.col; ctx.globalAlpha = sel === p.id ? 1 : 0.85;
          ctx.beginPath(); ctx.ellipse(g.px + g.pw / 2, y, wide, spread, 0, 0, Math.PI * 2); ctx.fill();
        });
        ctx.restore(); ctx.globalAlpha = 1;
      }
      // solvent front line
      if (run > 0) { const fy = g.origin - frontMM() * g.mm; ctx.strokeStyle = "rgba(70,110,140,.7)"; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(g.px, fy); ctx.lineTo(g.px + g.pw, fy); ctx.stroke(); }
      // labels
      ctx.font = `600 11px "Segoe UI", system-ui, sans-serif`; ctx.textBaseline = "middle"; ctx.fillStyle = "#a8b8ad"; ctx.textAlign = "right";
      ctx.fillText("origin (pencil)", g.px - 40, g.origin);
      if (run > 0) ctx.fillText("solvent front", g.px - 40, g.origin - frontMM() * g.mm);
      // measurement
      if (sel && state === "done") {
        const p = PIGMENTS.find(x => x.id === sel), d = p.rf * FRONT_MM, x1 = g.px + g.pw + 18, x2 = x1 + 66;
        const arrow = (x, y0, y1, txt, col) => {
          ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.moveTo(x, y0); ctx.lineTo(x, y1); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(x - 4, y1 + 6); ctx.lineTo(x, y1); ctx.lineTo(x + 4, y1 + 6); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(x - 5, y0); ctx.lineTo(x + 5, y0); ctx.stroke();
          ctx.textAlign = "left"; ctx.font = `700 11px "Cascadia Mono", Consolas, monospace`; ctx.fillText(txt, x + 8, (y0 + y1) / 2);
        };
        arrow(x1, g.origin, g.origin - d * g.mm, `${Math.round(d)} mm`, "#f5c04e");
        arrow(x2, g.origin, g.origin - FRONT_MM * g.mm, `${FRONT_MM} mm`, "#93ecf0");
      }
    }
    const view = PS.canvasView(canvas, { animate: false, draw(ctx, w, h, dt) { W = w; H = h; draw(ctx, dt); } });

    function finish() {
      state = "done"; view.animate(false);
      runBtn.textContent = "Finished: measure the bands"; runBtn.disabled = true;
      list.innerHTML = "";
      PIGMENTS.forEach(p => {
        const b = el("button", { class: "chip-toggle", "aria-pressed": "false" }, [el("i", { style: `background:${p.col}` }), el("span", { text: `Band at ${Math.round(p.rf * FRONT_MM)} mm` })]);
        b.addEventListener("click", () => pick(p.id));
        list.append(b);
      });
      read.className = "info-card is-empty"; read.textContent = "Four bands. Select one (on the paper or in the list) to measure it.";
    }
    function pick(id) {
      sel = id;
      [...list.children].forEach((b, i) => b.setAttribute("aria-pressed", String(PIGMENTS[i].id === id)));
      const p = PIGMENTS.find(x => x.id === id), d = Math.round(p.rf * FRONT_MM);
      read.className = "info-card"; read.innerHTML = "";
      read.append(
        el("div", { class: "meta" }, [el("span", { class: "tag tag--sci", text: p.look })]),
        el("h4", { text: p.name }),
        el("p", { class: "rf-calc", html: `R<sub>f</sub> = distance moved by pigment ÷ distance moved by solvent = ${d} mm ÷ ${FRONT_MM} mm = <b>${(d / FRONT_MM).toFixed(2)}</b>` }),
        el("p", { text: PS.pick(p.text) })
      );
      measured.add(id); PS.store.set("chromMeasured", [...measured]);
      task.set(measured.size);
      if (measured.size >= PIGMENTS.length) PS.progress.done("c2-chrom");
      view.request();
    }

    runBtn.addEventListener("click", () => {
      if (state === "blank") { state = "spotted"; runBtn.textContent = "Stand it in the solvent and run"; view.request(); }
      else if (state === "spotted") { state = "running"; runBtn.textContent = "Running…"; runBtn.disabled = true; view.animate(true); }
    });
    resetBtn.addEventListener("click", () => {
      state = "blank"; run = 0; sel = null; view.animate(false);
      runBtn.disabled = false; runBtn.textContent = "Spot the leaf extract"; list.innerHTML = "";
      read.className = "info-card is-empty"; read.textContent = "Run the chromatogram, then select a band to measure it.";
    });
    canvas.addEventListener("click", e => {
      if (state !== "done") return;
      const r = canvas.getBoundingClientRect(), y = e.clientY - r.top, g = geo();
      let best = null, bd = 14;
      PIGMENTS.forEach(p => { const py = g.origin - p.rf * FRONT_MM * g.mm; if (Math.abs(py - y) < bd) { bd = Math.abs(py - y); best = p.id; } });
      if (best) pick(best);
    });
    PS.on("depth", () => { if (sel) pick(sel); });
  });

  /* ---------------- 2.4 Checkpoint ---------------- */
  PS.module("light-quiz", function () {
    PS.quiz({ root: $("#quiz2"), task: $("#quiz2Task"), checkId: "c2-quiz", storeKey: "quiz2Answered", questions: [
      { q: "Why do most leaves look green?",
        o: ["Chlorophyll absorbs little green light, so it is reflected or passes through", "Chlorophyll absorbs green light more strongly than any other colour", "Green is the brightest colour in sunlight", "Leaves are full of green water"], a: 0,
        why: "We see the light that is <em>not</em> absorbed. Chlorophylls absorb violet–blue and red strongly but green weakly, so the light leaving a leaf is rich in green." },
      { q: "In Engelmann's experiment, why did the bacteria crowd under violet–blue and red light?",
        o: ["The alga released most oxygen there, because those colours drive photosynthesis fastest", "The bacteria are attracted to the colours themselves", "Blue and red light are the warmest", "The alga leaked sugar there for the bacteria to eat"], a: 0,
        why: "The bacteria swim towards oxygen. Most O₂ was released where photosynthesis was fastest, so the bacteria mapped out the action spectrum. In white light they spread evenly, which rules out other explanations." },
      { q: "At about 480 nm chlorophyll a absorbs almost nothing, yet photosynthesis still runs quite fast. Why?",
        o: ["Chlorophyll b and carotenoids absorb it and pass the energy to chlorophyll a", "Light at 480 nm does not need a pigment", "Carotenoids make sugar by themselves", "The plant switches to a different process at that wavelength"], a: 0,
        why: "Accessory pigments widen the range of usable light. They absorb wavelengths that chlorophyll a misses and transfer the energy to chlorophyll a in the reaction centres." },
      { q: "On a chromatogram, carotene travels furthest up the paper. What does this tell you?",
        o: ["It is the most soluble in the solvent and the least held back by the paper", "It is the heaviest pigment", "It is the most important pigment for photosynthesis", "There is more carotene in the leaf than any other pigment"], a: 0,
        why: "How far a pigment travels depends on how well it dissolves in the moving solvent compared with how strongly it sticks to the paper, not on its importance or amount. That ratio is its R<sub>f</sub>." }
    ] });
  });
})(window.PS);
