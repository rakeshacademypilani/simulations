/* =====================================================================
   Chamber 1 · 1.1 Leaf photo with hotspots, 1.2 Equation explorer,
   atom balance, oxygen tracing and the predict-then-reveal question.
   ===================================================================== */
(function (PS) {
  "use strict";
  const { $, $$, el } = PS;

  /* ---------------- 1.1 Leaf hotspots ---------------- */
  const LEAF_SPOTS = [
    { id: "veins", x: 50, y: 61, name: "Midrib and veins",
      text: {
        explore: "The veins are the leaf's pipes. They bring in water from the roots and carry sugar away to the rest of the plant.",
        understand: "Veins contain xylem, which brings water and minerals up from the roots, and phloem, which carries sugars (mainly sucrose) away to other parts of the plant. The fine network means no cell is far from a vein.",
        master: "Each vein is a vascular bundle: xylem supplies water for photolysis and to replace water lost by transpiration; phloem exports sucrose made from Calvin cycle products. The dense minor-vein network keeps every mesophyll cell within a few cells of a supply."
      } },
    { id: "blade", x: 76, y: 74, name: "Broad, thin blade",
      text: {
        explore: "A leaf is wide and flat to catch as much light as possible, and thin so that gases can reach every cell quickly.",
        understand: "A large surface area absorbs more light. Because the leaf is only a fraction of a millimetre thick, carbon dioxide has only a short distance to diffuse from the stomata to the cells that use it.",
        master: "Thinness keeps diffusion paths for CO₂ short: it enters mainly through stomata on the lower surface and diffuses through air spaces in the spongy mesophyll, while palisade cells packed under the upper surface intercept most of the light."
      } },
    { id: "green", x: 28, y: 76, name: "Why is it green?",
      text: {
        explore: "Leaves look green because chlorophyll absorbs red and blue light and lets the green light through or bounces it back.",
        understand: "Chlorophyll absorbs mainly blue and red light. Green light is absorbed least, so more of it is reflected or transmitted; here the leaf is lit from behind, so we see the green light passing through.",
        master: "Chlorophyll a absorbs most strongly near 430 nm and 662 nm (measured in solvent); chlorophyll b and carotenoids widen the range of wavelengths used. Green is absorbed weakly, not at all zero: deep inside a leaf it still drives some photosynthesis."
      } },
    { id: "petiole", x: 6, y: 66, name: "Leaf stalk (petiole)",
      text: {
        explore: "The stalk joins the leaf to the stem and holds it out into the light.",
        understand: "The petiole connects the blade to the stem. Xylem and phloem run through it, and it holds the leaf out where it can catch light.",
        master: "Xylem and phloem pass through the petiole between stem and blade. In many plants the petiole can bend to change the leaf's angle, tracking the Sun or turning edge-on to avoid harmful, very strong light."
      } }
  ];

  PS.module("intro-leaf", function () {
    const holder = $("#leafFigure");
    const fig = PS.photo("leaf", { caption: "A leaf lit from behind" });
    fig.style.height = "100%";
    holder.appendChild(fig);
    const info = $("#leafInfo");
    const task = PS.task($("#leafTask"), LEAF_SPOTS.length);
    const seen = new Set(PS.store.get("leafSeen", []));
    let active = null;
    const btns = LEAF_SPOTS.map(s => {
      const b = el("button", { class: "hotspot", style: `left:${s.x}%;top:${s.y}%`, "aria-label": s.name, "aria-expanded": "false", "aria-controls": "leafInfo" });
      b.addEventListener("click", () => show(s, b));
      fig.appendChild(b);
      if (seen.has(s.id)) b.classList.add("is-seen");
      return b;
    });
    function render() {
      if (!active) return;
      info.classList.remove("is-empty");
      info.innerHTML = "";
      info.append(el("h4", { text: active.name }), el("p", { text: PS.pick(active.text) }));
    }
    function show(s, b) {
      active = s;
      btns.forEach(x => x.setAttribute("aria-expanded", String(x === b)));
      b.classList.add("is-seen");
      seen.add(s.id); PS.store.set("leafSeen", [...seen]);
      task.set(seen.size);
      if (seen.size >= LEAF_SPOTS.length) PS.progress.done("c1-leaf");
      render();
    }
    task.set(seen.size);
    PS.on("depth", render);
  });

  /* ---------------- 1.2 Equation explorer ---------------- */
  const TERMS = {
    co2: { title: "6 CO₂ · carbon dioxide", stage: "calvin",
      from: "The air", route: "Enters the leaf through stomata, then diffuses through air spaces into the mesophyll cells and their chloroplasts.",
      text: {
        explore: "Carbon dioxide gives the plant the carbon atoms it needs to build sugar. Every carbon atom in a plant's body came from CO₂ in the air.",
        understand: "CO₂ is fixed in the Calvin cycle: the enzyme RuBisCO attaches it to a 5-carbon sugar called RuBP. Six CO₂ are needed for each glucose, because glucose has six carbon atoms.",
        master: "RuBisCO carboxylates RuBP (5C); the unstable 6C product splits at once into two molecules of 3-phosphoglycerate (3-PGA). Each CO₂ fixed costs 3 ATP and 2 NADPH by the time RuBP has been regenerated, so 6 CO₂ → one hexose costs 18 ATP and 12 NADPH."
      } },
    h2o: { title: "6 H₂O · water", stage: "light",
      from: "The soil", route: "Absorbed by root hairs, carried up the xylem and through the leaf veins to the mesophyll cells.",
      text: {
        explore: "Water is split apart inside the chloroplast. This gives the plant the hydrogen it needs to make sugar, and it releases oxygen.",
        understand: "In photolysis, light energy captured by photosystem II splits water into oxygen, hydrogen ions (H⁺) and electrons. The electrons replace those lost by chlorophyll and are finally used to turn NADP⁺ into NADPH.",
        master: "2H₂O → 4H⁺ + 4e⁻ + O₂, catalysed by the oxygen-evolving complex (a Mn₄CaO₅ cluster) of photosystem II. Water is the electron donor and NADP⁺ the final electron acceptor. The “6 H₂O” is a net figure: the fuller equation splits 12 H₂O and makes 6 new ones."
      } },
    light: { title: "Light energy", stage: "light",
      from: "The Sun (or a lamp)", route: "Absorbed by pigments built into the thylakoid membranes.",
      text: {
        explore: "Light is the energy source. It is not a substance, so it is not counted like the atoms, but without it the reaction cannot happen.",
        understand: "Light energy is absorbed by chlorophyll and converted into chemical energy in ATP and NADPH. It is written above the arrow because it is an energy input, not a reactant made of atoms.",
        master: "Photons excite the reaction-centre chlorophylls of photosystem II (P680) and photosystem I (P700). Two photons move each electron from water to NADP⁺, so at least eight photons are needed for every O₂ released. Energy flows: light → excited electrons → proton gradient → ATP, and → NADPH."
      } },
    chl: { title: "Chlorophyll", stage: "light",
      from: "Made by the plant", route: "Held in protein complexes in the thylakoid membranes.",
      text: {
        explore: "Chlorophyll is the green pigment that catches light. It is written on the arrow because it is needed but is not used up.",
        understand: "Chlorophyll is a pigment that absorbs mainly red and blue light. It makes the reaction possible but is not consumed, so it goes on the arrow, not with the reactants.",
        master: "Chlorophyll a is the main pigment; chlorophyll b and carotenoids are accessory pigments that pass absorbed energy to the reaction-centre chlorophylls. Each chlorophyll molecule has a porphyrin ring with a magnesium ion at its centre, which is why plants need magnesium."
      } },
    glucose: { title: "C₆H₁₂O₆ · glucose", stage: "calvin",
      from: "Built in the chloroplast and cytosol", route: "Stored as starch, or turned into sucrose and carried away in the phloem.",
      text: {
        explore: "Sugar is the plant's food. The plant uses it for energy, to grow, and to make starch for storage and cellulose for its cell walls.",
        understand: "Glucose stands for the sugar made overall. The Calvin cycle actually makes a 3-carbon sugar, G3P, and two G3P provide the carbon for one glucose. Much of the product becomes sucrose (transported) or starch (stored).",
        master: "The Calvin cycle exports glyceraldehyde 3-phosphate (G3P), a triose phosphate, not glucose. Three turns fix 3 CO₂ and release one G3P; six turns supply the carbon for one hexose. Triose phosphate becomes sucrose in the cytosol or starch in the chloroplast."
      } },
    o2: { title: "6 O₂ · oxygen", stage: "light",
      from: "Water, split in the thylakoids", route: "Diffuses out of the chloroplast and the cell, through the air spaces and out of the stomata.",
      text: {
        explore: "Oxygen is a by-product. The plant uses some of it to respire and releases the rest into the air, where we breathe it.",
        understand: "All of the oxygen released comes from water, not from carbon dioxide. Plants respire all the time too, but in good light they make much more O₂ than they use.",
        master: "Proved with the heavy isotope oxygen-18 (Ruben and Kamen, 1941): when the water carried ¹⁸O, the O₂ released carried ¹⁸O; when only the CO₂ was labelled, the O₂ did not. The oxygen atoms of CO₂ end up in the carbohydrate and in new water."
      } }
  };
  const STAGE_TAG = { light: ["tag tag--light", "Light-dependent reactions"], calvin: ["tag tag--calvin", "Calvin cycle"] };
  const USED = { co2: "Used in", h2o: "Used in", light: "Used in", chl: "Works in", glucose: "Made by", o2: "Made by" };

  PS.module("intro-equation", function () {
    const terms = $$(".eq-term");
    const detail = $("#eqDetail");
    const task = PS.task($("#eqTask"), terms.length);
    const seen = new Set(PS.store.get("eqSeen", []));
    let active = null;
    function render() {
      if (!active) return;
      const t = TERMS[active];
      detail.classList.remove("is-empty");
      detail.innerHTML = "";
      const [cls, name] = STAGE_TAG[t.stage];
      detail.append(
        el("div", { class: "meta" }, [el("span", { class: cls, text: USED[active] + ": " + name })]),
        el("h4", { text: t.title }),
        el("dl", { class: "route" }, [el("dt", { text: "Source" }), el("dd", { text: t.from }), el("dt", { text: "Route" }), el("dd", { text: t.route })]),
        el("p", { text: PS.pick(t.text) })
      );
    }
    terms.forEach(b => {
      if (seen.has(b.dataset.term)) b.classList.add("is-seen");
      b.addEventListener("click", () => {
        active = b.dataset.term;
        terms.forEach(x => x.setAttribute("aria-pressed", String(x === b)));
        b.classList.add("is-seen");
        seen.add(active); PS.store.set("eqSeen", [...seen]);
        task.set(seen.size);
        if (seen.size >= terms.length) PS.progress.done("c1-terms");
        render();
      });
    });
    task.set(seen.size);
    PS.on("depth", render);

    /* Atom balance: dots for every atom on each side */
    const SIDES = {
      C: { colour: "var(--atom-c)", l: 6, r: 6, note: "6 in CO₂ → 6 in glucose" },
      H: { colour: "var(--atom-h)", l: 12, r: 12, note: "12 in water → 12 in glucose" },
      O: { colour: "#ff8a7a", l: 18, r: 18, note: "12 in CO₂ + 6 in water → 6 in glucose + 12 in O₂" }
    };
    const atomsEl = $("#atoms");
    Object.keys(SIDES).forEach(k => {
      const s = SIDES[k];
      const dots = n => { const d = el("div", { class: "dots" }); for (let i = 0; i < n; i++) d.append(el("i", { style: `background:${s.colour};transition-delay:${i * 22}ms` })); return d; };
      const L = dots(s.l); L.classList.add("r");
      atomsEl.append(el("div", { class: "atoms-row", title: s.note }, [el("span", { class: "el", text: k }), L, el("span", { class: "eqsign", text: "=" }), dots(s.r), el("span", { class: "n", text: s.l })]));
    });
    const atomsBtn = $("#atomsBtn");
    atomsBtn.addEventListener("click", () => {
      const on = atomsBtn.getAttribute("aria-pressed") !== "true";
      atomsBtn.setAttribute("aria-pressed", String(on));
      atomsEl.classList.toggle("is-on", on);
      $("#atomsNote").textContent = on
        ? "Balanced: 6 carbon, 12 hydrogen and 18 oxygen atoms on each side. Atoms are rearranged, never created or destroyed. Light is energy, so it has no atoms to count."
        : "Press “Count the atoms” to check that no atom is created or destroyed.";
      if (on) PS.progress.done("c1-atoms");
    });

    /* Oxygen tracing: reveals the fuller equation */
    const traceBtn = $("#traceBtn"), full = $("#eqFull"), panel = $("#eqPanel");
    traceBtn.addEventListener("click", () => {
      const on = traceBtn.getAttribute("aria-pressed") !== "true";
      traceBtn.setAttribute("aria-pressed", String(on));
      full.hidden = !on;
      panel.classList.toggle("trace-o", on);
    });

    /* Predict, then reveal */
    const result = $("#predictResult");
    const answers = $$("[data-guess]");
    answers.forEach(b => b.addEventListener("click", () => {
      const g = b.dataset.guess, right = g === "h2o";
      answers.forEach(x => { x.disabled = true; x.setAttribute("aria-pressed", String(x === b)); });
      result.innerHTML = "";
      result.append(
        el("p", { html: right ? "<b>Correct.</b> All of the oxygen gas comes from <b>water</b>." : `<b>Not quite.</b> It comes only from <b>water</b>, not from ${g === "co2" ? "CO₂" : "both"}. Many scientists once thought the same as you.` }),
        el("p", { text: "In 1941 Samuel Ruben and Martin Kamen gave algae water made with heavy oxygen (oxygen-18). The oxygen gas released contained oxygen-18. When they labelled the CO₂ instead, the oxygen gas did not. So photosynthesis splits water and releases its oxygen; the oxygen from CO₂ ends up in the sugar and in new water." }),
        el("button", { class: "btn btn--sm", text: "Try again", onclick: () => { answers.forEach(x => { x.disabled = false; x.removeAttribute("aria-pressed"); }); result.classList.remove("is-shown"); } })
      );
      result.classList.add("is-shown");
      PS.progress.done("c1-oxygen");
    }));
  });
})(window.PS);
