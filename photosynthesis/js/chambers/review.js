/* =====================================================================
   Chamber 8 · Check your understanding: 8.1 follow the atoms (ordering
   puzzles), 8.2 final challenge (scored on first attempts, with a figure
   drawn from the chamber 7 model), 8.3 journey summary (printable).
   ===================================================================== */
(function (PS) {
  "use strict";
  const { $, $$, el } = PS;

  const TRACES = {
    carbon: { check: "c8-carbon", task: "#carbonTask", steps: [
      "A CO₂ molecule in the air diffuses into the leaf through an open stoma",
      "It diffuses through the air spaces between the spongy mesophyll cells",
      "It dissolves in the film of water on a mesophyll cell wall and diffuses into the cell",
      "It crosses the chloroplast envelope into the stroma",
      "RuBisCO joins it to RuBP, and the product splits into two 3-PGA",
      "ATP and NADPH reduce 3-PGA to G3P",
      "G3P leaves the chloroplast and is built into sucrose in the cytoplasm",
      "The sucrose is carried to other parts of the plant in the phloem"
    ], win: "The carbon atom went from the air to a sugar travelling in the phloem: chambers 3, 4 and 6 in one journey." },
    oxygen: { check: "c8-oxygen", task: "#oxygenTask", steps: [
      "A water molecule enters a root hair cell from the soil by osmosis",
      "It is carried up the stem in the xylem",
      "It leaves a vein in the leaf and moves into a mesophyll cell",
      "It enters a chloroplast and reaches the thylakoid lumen",
      "Photosystem II's water-splitting complex removes its electrons: 2H₂O → O₂ + 4H⁺ + 4e⁻",
      "The O₂ diffuses out of the chloroplast and the cell into the air spaces",
      "It leaves the leaf through a stoma"
    ], win: "The oxygen you breathe came from water, not from CO₂. Ruben and Kamen showed this in 1941 with the heavy isotope ¹⁸O." }
  };

  PS.module("review", function () {
    /* ---- 8.1 Ordering puzzles --------------------------------------- */
    const pool = $("#tracePool"), seq = $("#traceSeq"), narr = $("#traceNarr");
    const taskOf = {}; Object.keys(TRACES).forEach(k => { taskOf[k] = PS.task($(TRACES[k].task), 1); taskOf[k].set(PS.progress.isDone(TRACES[k].check) ? 1 : 0); });
    let mode = "carbon", order = [], shuffled = [];
    function setup() {
      const n = TRACES[mode].steps.length;
      do { shuffled = [...Array(n).keys()].sort(() => Math.random() - 0.5); } while (shuffled.every((v, i) => v === i));
      order = []; render();
      narr.innerHTML = PS.progress.isDone(TRACES[mode].check) ? "You have solved this one before. Try it again, or switch atoms." : `Click the ${n} steps in the order they happen.`;
    }
    function render(marks) {
      const S = TRACES[mode].steps;
      pool.innerHTML = ""; seq.innerHTML = "";
      shuffled.filter(i => !order.includes(i)).forEach(i => pool.append(el("button", { class: "trace-card", text: S[i], onclick: () => { order.push(i); render(); } })));
      order.forEach((i, pos) => {
        const cls = marks ? (marks[pos] ? "is-right" : "is-wrong") : "";
        seq.append(el("li", { class: cls }, [el("button", { class: "trace-card", text: S[i], title: "Send this step back", onclick: () => { order.splice(pos, 1); render(); } })]));
      });
      if (!pool.children.length) pool.append(el("p", { class: "model-note", text: "All steps placed. Press Check." }));
      $("#traceCheck").disabled = order.length < S.length;
      $("#traceUndo").disabled = !order.length;
    }
    $("#traceCheck").addEventListener("click", () => {
      const marks = order.map((v, i) => v === i), right = marks.filter(Boolean).length, T = TRACES[mode];
      render(marks);
      if (right === marks.length) {
        narr.innerHTML = `<b>All ${right} in the right order.</b> ${T.win}`;
        if (PS.progress.done(T.check)) taskOf[mode].set(1);
      } else narr.innerHTML = `<b>${right} of ${marks.length} are in the right place.</b> The ones marked in orange are not. Click a step to send it back, then place it again.`;
    });
    $("#traceUndo").addEventListener("click", () => { order.pop(); render(); });
    $("#traceReset").addEventListener("click", setup);
    $$("#traceMode [data-trace]").forEach(b => b.addEventListener("click", () => {
      mode = b.dataset.trace; $$("#traceMode [data-trace]").forEach(x => x.setAttribute("aria-checked", String(x === b))); setup();
    }));
    setup();

    /* ---- 8.2 Figure 1: light-response curves from the lab model ----- */
    function txt(ctx, s, x, y, col, size, w, al) { ctx.fillStyle = col; ctx.font = `${w || 700} ${size}px "Segoe UI", system-ui, sans-serif`; ctx.textAlign = al || "center"; ctx.textBaseline = "middle"; ctx.fillText(s, x, y); }
    PS.canvasView($("#figCanvas"), { animate: false, draw(ctx, W, H) {
      const fs = Math.max(10, Math.min(12, W / 50)), px = 44, py = 14, pw = W - px - 40, ph = H - py - 40;
      const X = v => px + v / 100 * pw, Y = v => py + ph - v / 50 * ph;
      ctx.clearRect(0, 0, W, H);
      ctx.strokeStyle = "rgba(255,255,255,.1)"; ctx.lineWidth = 1;
      for (let v = 0; v <= 50; v += 10) { ctx.beginPath(); ctx.moveTo(px, Y(v)); ctx.lineTo(px + pw, Y(v)); ctx.stroke(); txt(ctx, String(v), px - 6, Y(v), "rgba(255,255,255,.5)", fs - 1, 600, "right"); }
      [0, 20, 40, 60, 80, 100].forEach(v => txt(ctx, String(v), X(v), py + ph + 12, "rgba(255,255,255,.5)", fs - 1, 600));
      txt(ctx, "Relative light intensity", px + pw / 2, H - 8, "rgba(255,255,255,.75)", fs, 700);
      ctx.save(); ctx.translate(11, py + ph / 2); ctx.rotate(-Math.PI / 2); txt(ctx, "Bubbles per minute", 0, 0, "rgba(255,255,255,.75)", fs, 700); ctx.restore();
      [[0.1, "#52d2da", "A"], [1.0, "#f5c04e", "B"]].forEach(([c, col, lab]) => {
        ctx.strokeStyle = col; ctx.lineWidth = 2.5; ctx.beginPath();
        for (let v = 1; v <= 100; v += 1) ctx.lineTo(X(v), Y(PS.lab.rate(10 / Math.sqrt(v / 100), c, 25)));
        ctx.stroke();
        txt(ctx, lab, X(100) + 12, Y(PS.lab.rate(10, c, 25)), col, fs + 2, 800);
      });
    } });

    /* ---- 8.2 Final challenge ----------------------------------------- */
    const scoreBox = $("#finalScore");
    const QS = [
      { q: "<b>Figure 1.</b> At high light intensity, what is limiting the rate on line A?",
        o: ["The hydrogencarbonate (CO₂) concentration", "Light intensity", "The amount of chlorophyll", "Nothing: the rate is as high as it can be"], a: 0,
        why: "Line B, with more hydrogencarbonate, reaches a much higher plateau under the same light, so CO₂ supply was limiting line A." },
      { q: "<b>Figure 1.</b> At low light, lines A and B are almost the same. Why?",
        o: ["Light is the limiting factor for both, so extra CO₂ makes little difference", "Both plants have run out of CO₂", "The temperature is different for each line", "The lamp is switched off"], a: 0,
        why: "When light limits, the rate depends on how fast the light reactions supply ATP and NADPH, whatever the CO₂ concentration." },
      { q: "Where does the oxygen released by photosynthesis come from?",
        o: ["Water", "Carbon dioxide", "Glucose", "Chlorophyll"], a: 0,
        why: "Water is split at photosystem II. Experiments with the isotope ¹⁸O (Ruben and Kamen, 1941) showed that the O₂ carries the label only when the water is labelled." },
      { q: "In which part of the chloroplast do the light-dependent reactions take place?",
        o: ["The thylakoid membranes", "The stroma", "The outer envelope", "The starch grains"], a: 0,
        why: "Photosystems, electron carriers and ATP synthase are all embedded in the thylakoid membranes. The Calvin cycle runs in the stroma." },
      { q: "Which products of the light-dependent reactions does the Calvin cycle use?",
        o: ["ATP and NADPH", "O₂ and glucose", "CO₂ and water", "Chlorophyll and RuBisCO"], a: 0,
        why: "ATP provides energy and NADPH provides electrons (reducing power) to turn 3-PGA into G3P. O₂ is a by-product that leaves the leaf." },
      { q: "Why do most leaves look green?",
        o: ["Chlorophyll absorbs red and blue light strongly but little green light, which is reflected or transmitted", "Chlorophyll absorbs green light most strongly", "Leaves contain green water", "Green light is the only colour plants can use"], a: 0,
        why: "The green light that is not absorbed reaches our eyes. Plants still use some green light, thanks to accessory pigments and light scattering inside the leaf." },
      { q: "On a hot, dry afternoon the stomata of a plant close. Why does this reduce photosynthesis?",
        o: ["Less CO₂ can enter the leaf", "Less light can enter the leaf", "Oxygen cannot be made without open stomata", "Water cannot reach the chloroplasts through closed stomata"], a: 0,
        why: "Closing stomata saves water but also cuts off the CO₂ supply, and the low CO₂ inside the leaf also increases photorespiration." },
      { q: "What does the enzyme RuBisCO do?",
        o: ["Joins CO₂ to RuBP, fixing carbon into an organic molecule", "Splits water molecules", "Makes ATP from ADP and phosphate", "Absorbs light energy"], a: 0,
        why: "RuBisCO catalyses carbon fixation, the first step of the Calvin cycle. Its weakness is that it can also react with O₂." },
      { q: "At night a plant takes in oxygen and gives out carbon dioxide. Why?",
        o: ["Respiration continues day and night, but photosynthesis stops in the dark", "Photosynthesis runs backwards in the dark", "The stomata only let gases out at night", "Plants only respire at night"], a: 0,
        why: "Plant cells respire all the time. In the light, photosynthesis is usually faster than respiration, so the net exchange is the other way round." },
      { q: "Overall, photosynthesis converts light energy into which form?",
        o: ["Chemical energy stored in sugars and other organic molecules", "Heat energy in the leaf", "Electrical energy stored in chlorophyll", "Kinetic energy of oxygen molecules"], a: 0,
        why: "The energy of absorbed photons ends up in the chemical bonds of sugars, which the plant (and everything that eats it) releases later in respiration." }
    ];
    PS.quiz({ root: $("#quizFinal"), task: $("#finalTask"), checkId: "c8-final", storeKey: "quizFinalAnswered", questions: QS,
      onScore(firsts) {
        const k = Object.keys(firsts), right = k.filter(i => firsts[i]).length;
        if (!k.length) { scoreBox.innerHTML = `<span class="overline">Your score</span><p>Answer the questions below. Your first answer to each one counts.</p>`; return; }
        let verdict = "";
        if (k.length === QS.length) verdict = right >= 9 ? "Outstanding: you have mastered the journey." : right >= 7 ? "Very good. Read the explanations for the ones you missed." : right >= 5 ? "A good start. Revisit the chambers linked in your journey summary." : "Keep exploring: the summary below shows where to look again.";
        scoreBox.innerHTML = `<span class="overline">Your score, first attempts</span><div class="score-row"><b>${right}</b><span>right, out of ${k.length} answered${k.length < QS.length ? ` (${QS.length - k.length} to go)` : ""}</span></div>` + (verdict ? `<p>${verdict}</p>` : "");
      } });

    /* ---- 8.3 Journey summary ------------------------------------------ */
    const sum = $("#journeySummary");
    function renderSummary() {
      const all = PS.progress.chambers(), pct = Math.round(PS.progress.overall() * 100);
      const done = all.reduce((s, c) => s + (c.checks || []).filter(k => PS.progress.isDone(k.id)).length, 0);
      const total = all.reduce((s, c) => s + (c.checks || []).length, 0);
      sum.innerHTML = "";
      sum.append(el("div", { class: "summary-head" }, [
        el("div", { class: "summary-pct" }, [el("b", { text: pct + "%" }), el("span", { text: `${done} of ${total} discoveries` })]),
        el("div", {}, [el("h3", { text: "Photosynthesis · journey summary" }), el("p", { class: "model-note", text: `${new Date().toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" })}` })])
      ]));
      const grid = el("div", { class: "summary-grid" });
      all.forEach(c => {
        const r = PS.progress.chamberRatio(c), open = (c.checks || []).filter(k => !PS.progress.isDone(k.id));
        const card = el("div", { class: "summary-card" + (r >= 1 ? " is-complete" : "") }, [
          el("div", { class: "summary-title" }, [el("span", { class: "n", text: String(c.num).padStart(2, "0") }), el("b", { text: c.title }), el("span", { class: "frac", text: `${(c.checks || []).length - open.length}/${(c.checks || []).length}` })]),
          el("div", { class: "bar", "aria-hidden": "true" }, [el("i", { style: `width:${Math.round(r * 100)}%` })])
        ]);
        if (open.length) {
          const ul = el("ul", { class: "summary-todo" });
          open.forEach(k => ul.append(el("li", {}, [el("a", { href: c.anchor, text: k.label })])));
          card.append(ul);
        } else card.append(el("p", { class: "model-note", text: "Every discovery made." }));
        grid.append(card);
      });
      sum.append(grid);
    }
    PS.on("progress", renderSummary);
    renderSummary();
    $("#printSummary").addEventListener("click", () => {
      renderSummary();
      document.body.classList.add("print-summary");
      const off = () => { document.body.classList.remove("print-summary"); window.removeEventListener("afterprint", off); };
      window.addEventListener("afterprint", off);
      window.print();
      setTimeout(off, 1000);
    });
    $("#restartJourney").addEventListener("click", () => {
      if (confirm("Clear all your discoveries and start the journey again?")) { PS.progress.reset(); location.reload(); }
    });
  });
})(window.PS);
