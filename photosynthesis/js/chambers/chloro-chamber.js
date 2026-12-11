/* =====================================================================
   Chamber 4 · The chloroplast
   4.1 Sort each step of photosynthesis into its compartment (3D lights up)
   4.2 Thylakoid membrane area calculator
   4.3 Endosymbiosis evidence
   4.4 Quiz
   ===================================================================== */
(function (PS) {
  "use strict";
  const { $, el } = PS;

  const PLACES = [
    { id: "membrane", name: "Thylakoid membrane", part: "thylakoid" },
    { id: "lumen", name: "Thylakoid lumen", part: "lumen" },
    { id: "stroma", name: "Stroma", part: "stroma" }
  ];
  const STEPS = [
    { t: "Light is absorbed by chlorophyll", a: "membrane", stage: "light",
      why: "Chlorophyll and carotenoids are held in protein complexes built into the thylakoid membranes." },
    { t: "Water is split and O₂ is released", a: "lumen", stage: "light",
      why: "The water-splitting complex of photosystem II faces the lumen, so water is split on the lumen side and its protons are released into the lumen." },
    { t: "Electrons are passed along a chain of carriers", a: "membrane", stage: "light",
      why: "The electron transport chain (PSII, plastoquinone, cytochrome b₆f, plastocyanin, PSI) sits in, or right on, the thylakoid membrane." },
    { t: "Protons (H⁺) build up, making it acidic", a: "lumen", stage: "light",
      why: "Protons are pumped into the lumen and released there by water splitting. In the light the lumen falls to about pH 5–6, while the stroma rises to about pH 8." },
    { t: "ATP synthase makes ATP", a: "membrane", stage: "light",
      why: "ATP synthase spans the thylakoid membrane. Protons flow through it from the lumen back to the stroma, and the ATP it makes is released into the stroma." },
    { t: "RuBisCO fixes CO₂", a: "stroma", stage: "calvin",
      why: "RuBisCO, probably the most abundant protein on Earth, is dissolved in the stroma, where it joins CO₂ to RuBP." },
    { t: "RuBP is regenerated", a: "stroma", stage: "calvin",
      why: "All the Calvin cycle's enzymes are in the stroma, using the ATP and NADPH released there by the light-dependent reactions." },
    { t: "Starch is stored", a: "stroma", stage: "after",
      why: "Starch grains form in the stroma from sugar made during the day, and are broken down again at night." }
  ];

  /* ---------------- 4.1 Sorter with 3D ---------------- */
  PS.module("chloro-where", function () {
    const root = $("#sorter");
    const task = PS.task($("#sortTask"), STEPS.length);
    const done = new Set(PS.store.get("sortDone", []));
    task.set(done.size);
    let inst = null;
    const scene = PS.SceneHost.mount($("#chl2Host"), ctx => PS.scenes.chloroplast(ctx, {}), {
      label: "3D model of a chloroplast; the compartment for each answer lights up.",
      loadingText: "Building the 3D chloroplast…"
    });
    scene.whenReady(i => { inst = i; if ($("#chl2Host").clientWidth < 480) i.setLabels(false); });

    STEPS.forEach((s, i) => {
      const card = el("div", { class: "sort-card" + (done.has(i) ? " is-done" : "") });
      const why = el("p", { class: "sort-why" });
      const btns = PLACES.map(p => {
        const b = el("button", { class: "btn btn--sm", text: p.name });
        b.addEventListener("click", () => {
          const right = p.id === s.a;
          btns.forEach(x => x.classList.remove("is-right", "is-wrong"));
          b.classList.add(right ? "is-right" : "is-wrong");
          const place = PLACES.find(x => x.id === s.a);
          why.innerHTML = (right ? "<strong>Yes.</strong> " : `<strong>Not quite: it's the ${place.name.toLowerCase()}.</strong> `) + s.why;
          card.classList.add("is-open");
          if (inst) { inst.select(place.part); scene.kick && scene.kick(); }
          if (right) {
            card.classList.add("is-done");
            done.add(i); PS.store.set("sortDone", [...done]); task.set(done.size);
            if (done.size >= STEPS.length) PS.progress.done("c4-sort");
          }
        });
        return b;
      });
      card.append(
        el("div", { class: "sort-head" }, [el("span", { class: "tag " + (s.stage === "light" ? "tag--light" : s.stage === "calvin" ? "tag--calvin" : "tag--sci"), text: s.stage === "light" ? "Light-dependent" : s.stage === "calvin" ? "Calvin cycle" : "Uses Calvin cycle sugar" }), el("b", { text: s.t })]),
        el("div", { class: "sort-btns", role: "group", "aria-label": "Where does it happen?" }, btns), why);
      root.append(card);
    });
  });

  /* ---------------- 4.2 Area calculator ---------------- */
  PS.module("chloro-area", function () {
    const g = $("#aGrana"), s = $("#aStack"), d = $("#aDiam");
    const task = PS.task($("#areaTask"), 1);
    task.set(PS.progress.isDone("c4-area") ? 1 : 0);
    // envelope: ellipsoid with semi-axes 2.6, 1.65, 1.0 µm (Knud Thomsen's formula, error < 1.1%)
    const a = 2.6, b = 1.65, c = 1.0, p = 1.6075;
    const ENV = 4 * Math.PI * Math.pow((Math.pow(a * b, p) + Math.pow(a * c, p) + Math.pow(b * c, p)) / 3, 1 / p);
    function render() {
      const n = +g.value, m = +s.value, D = +d.value;
      $("#oGrana").textContent = n; $("#oStack").textContent = m; $("#oDiam").textContent = D.toFixed(2) + " µm";
      const disc = Math.PI * (D / 2) * (D / 2), thy = n * m * 2 * disc, ratio = thy / ENV;
      $("#areaCalc").innerHTML =
        `<div><span>Membrane area of one thylakoid</span><b>2 × π × (${(D / 2).toFixed(3)} µm)² = ${(2 * disc).toFixed(3)} µm²</b></div>` +
        `<div><span>Thylakoids in the chloroplast</span><b>${n} × ${m} = ${n * m}</b></div>` +
        `<div><span>Total thylakoid membrane</span><b>${thy.toFixed(0)} µm²</b></div>` +
        `<div><span>Envelope (outer surface)</span><b>${ENV.toFixed(0)} µm²</b></div>`;
      const max = Math.max(thy, ENV);
      $("#areaBars").innerHTML = "";
      $("#areaBars").append(
        el("div", { class: "area-bar" }, [el("span", { text: "Envelope" }), el("i", { style: `width:${ENV / max * 100}%;background:var(--text-2)` }), el("b", { text: "1×" })]),
        el("div", { class: "area-bar" }, [el("span", { text: "Thylakoids" }), el("i", { style: `width:${thy / max * 100}%;background:var(--leaf-400)` }), el("b", { text: ratio.toFixed(1) + "×" })]));
      $("#areaText").innerHTML = "";
      $("#areaText").append(el("h4", { text: `${ratio.toFixed(1)} times the chloroplast's own surface` }), el("p", { text: PS.pick({
        explore: "Stacking thin membranes like a pile of coins packs a huge area into a tiny space. More membrane means more chlorophyll to catch light.",
        understand: "Folding the membrane into stacks of thylakoids gives a very large surface for the pigments, electron carriers and ATP synthase of the light-dependent reactions, inside a structure only a few micrometres long.",
        master: "Grana stacking also sorts the complexes: PSII and its light-harvesting complexes are concentrated in the stacked regions, while PSI and ATP synthase sit in the unstacked stroma lamellae and grana margins, facing the stroma, so the NADPH (made from PSI's electrons) and ATP are delivered straight to the Calvin cycle."
      }) }));
      if (ratio >= 10 && PS.progress.done("c4-area")) task.set(1);
    }
    [g, s, d].forEach(x => x.addEventListener("input", render));
    PS.on("depth", render);
    render();
  });

  /* ---------------- 4.3 Evidence ---------------- */
  const CLUES = [
    { t: "Two membranes", chl: "Surrounded by an envelope of two membranes", bac: "A cyanobacterium has its own cell membrane",
      d: "The inner membrane matches the bacterium's own membrane; the outer one is thought to come from the host cell that engulfed it (with later changes)." },
    { t: "Its own DNA", chl: "Circular DNA, not wrapped round histones", bac: "Circular DNA, not wrapped round histones",
      d: "The plant's nuclear DNA is linear and wound round histone proteins. Chloroplast DNA looks like a bacterium's, and carries about 100 genes." },
    { t: "Its own ribosomes", chl: "70S ribosomes", bac: "70S ribosomes",
      d: "The cytoplasm of the plant cell has larger 80S ribosomes. Antibiotics that block bacterial ribosomes also block protein synthesis in chloroplasts." },
    { t: "It divides itself", chl: "New chloroplasts come only from existing ones, by splitting in two", bac: "Divides by binary fission",
      d: "A cell cannot build a chloroplast from scratch. If a cell's chloroplasts were all lost, it could not make new ones." },
    { t: "Its closest relatives", chl: "Thylakoids with photosystems I and II, releasing O₂", bac: "Cyanobacteria have thylakoids with the same photosystems",
      d: "Comparing gene sequences places chloroplast genes inside the cyanobacteria family tree. Most of the original bacterial genes have since moved to the nucleus." }
  ];
  PS.module("chloro-origin", function () {
    const root = $("#evidence");
    const task = PS.task($("#originTask"), CLUES.length);
    const seen = new Set(PS.store.get("cluesSeen", []));
    task.set(seen.size);
    CLUES.forEach((c, i) => {
      const body = el("div", { class: "clue-body" }, [
        el("div", { class: "clue-compare" }, [
          el("div", {}, [el("span", { text: "Chloroplast" }), el("p", { text: c.chl })]),
          el("div", {}, [el("span", { text: "Cyanobacterium" }), el("p", { text: c.bac })])
        ]),
        el("p", { class: "clue-d", text: c.d })
      ]);
      const btn = el("button", { class: "clue-btn", "aria-expanded": "false" }, [el("span", { class: "n", text: String(i + 1).padStart(2, "0") }), el("b", { text: c.t })]);
      const card = el("div", { class: "clue" + (seen.has(i) ? " is-seen" : "") }, [btn, body]);
      btn.addEventListener("click", () => {
        const open = btn.getAttribute("aria-expanded") !== "true";
        btn.setAttribute("aria-expanded", String(open)); card.classList.toggle("is-open", open);
        if (open) { card.classList.add("is-seen"); seen.add(i); PS.store.set("cluesSeen", [...seen]); task.set(seen.size); if (seen.size >= CLUES.length) PS.progress.done("c4-origin"); }
      });
      root.append(card);
    });
  });

  /* ---------------- 4.4 Checkpoint ---------------- */
  PS.module("chloro-quiz", function () {
    PS.quiz({ root: $("#quiz4"), task: $("#quiz4Task"), checkId: "c4-quiz", storeKey: "quiz4Answered", questions: [
      { q: "Why are thylakoids stacked into grana?",
        o: ["To pack a very large membrane area, for pigments and electron carriers, into a small space", "To store starch between the layers", "To keep the chloroplast from bursting", "To let CO₂ pass through more easily"], a: 0,
        why: "The light-dependent reactions happen on membranes. Stacking gives many times the chloroplast's own surface area, as you calculated." },
      { q: "Into which compartment are protons pumped during the light-dependent reactions?",
        o: ["The thylakoid lumen, which becomes acidic", "The stroma, which becomes acidic", "The space between the two envelope membranes", "Out of the chloroplast into the cytoplasm"], a: 0,
        why: "Protons accumulate in the lumen (about pH 5–6 in the light), while the stroma becomes alkaline (about pH 8). Flowing back through ATP synthase, they drive ATP synthesis." },
      { q: "Why does the Calvin cycle happen in the stroma?",
        o: ["Its enzymes, including RuBisCO, are there, and ATP and NADPH are released into it", "It needs to be close to the light", "The stroma is the only place with water", "The thylakoid lumen is too small"], a: 0,
        why: "ATP synthase and the enzyme that makes NADPH face the stroma, so their products are delivered exactly where the Calvin cycle enzymes are dissolved." },
      { q: "Which observation best supports the idea that chloroplasts descend from bacteria?",
        o: ["They have their own circular DNA and 70S ribosomes, like bacteria", "They are green, like some bacteria", "They are found in leaves", "They contain water and enzymes"], a: 0,
        why: "Circular DNA without histones, 70S ribosomes, two membranes and division by fission are all bacterial features. Gene sequences point to cyanobacteria." }
    ] });
  });
})(window.PS);
