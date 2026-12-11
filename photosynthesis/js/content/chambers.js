/* =====================================================================
   The learning journey: eight chambers. This list drives the journey
   panel, the progress ring and the journey summary in chamber 8.
   A chamber is "open" when it has an anchor (its section exists on the
   page). To add one in a later phase: give it an anchor and checks, and
   add its section + module files. "phase" = the build phase it belongs to.
   ===================================================================== */
(function (PS) {
  "use strict";
  const C = [
    {
      id: "intro", num: 1, phase: 1, anchor: "#ch-intro",
      title: "What is photosynthesis?",
      summary: "What goes in, what comes out, and where in the plant it happens.",
      checks: [
        { id: "c1-leaf",   label: "Explored the parts of a leaf" },
        { id: "c1-terms",  label: "Explored every part of the equation" },
        { id: "c1-atoms",  label: "Checked that the equation balances" },
        { id: "c1-oxygen", label: "Predicted where the oxygen comes from" },
        { id: "c1-dark",   label: "Turned off the light and watched both stages" },
        { id: "c1-noco2",  label: "Took away the CO₂" },
        { id: "c1-scale",  label: "Zoomed from a leaf to a chloroplast" },
        { id: "c1-parts",  label: "Identified six parts of a chloroplast" },
        { id: "c1-quiz",   label: "Answered the checkpoint questions" }
      ]
    },
    { id: "light", num: 2, phase: 2, anchor: "#ch-light", title: "Light and pigments",
      summary: "Why leaves are green. Measure what each pigment absorbs, repeat Engelmann's experiment and separate a leaf's pigments.",
      tags: ["Absorption spectrum", "Action spectrum", "Chromatography"],
      checks: [
        { id: "c2-green",     label: "Found the colour leaves reflect" },
        { id: "c2-peaks",     label: "Found both absorption peaks of chlorophyll a" },
        { id: "c2-action",    label: "Found light used thanks to accessory pigments" },
        { id: "c2-engelmann", label: "Predicted and ran Engelmann's experiment" },
        { id: "c2-chrom",     label: "Measured the Rf of every pigment" },
        { id: "c2-quiz",      label: "Answered the chamber 2 questions" }
      ] },
    { id: "leaf", num: 3, phase: 2, anchor: "#ch-leaf", title: "Inside the leaf",
      summary: "Follow CO₂, water, oxygen and sugar through a real leaf section, and take control of the stomata.",
      tags: ["Mesophyll", "Stomata", "Xylem and phloem"],
      checks: [
        { id: "c3-routes",  label: "Followed all four molecules through the leaf" },
        { id: "c3-open",    label: "Made a stoma open in the light" },
        { id: "c3-drought", label: "Saw how drought closes stomata" },
        { id: "c3-quiz",    label: "Answered the chamber 3 questions" }
      ] },
    { id: "chloroplast", num: 4, phase: 2, anchor: "#ch-chloro", title: "The chloroplast",
      summary: "Match each step to its compartment on the 3D model, calculate why membranes are stacked, and weigh the evidence that chloroplasts were once bacteria.",
      tags: ["3D model", "Thylakoid", "Stroma"],
      checks: [
        { id: "c4-sort",   label: "Placed every step in its compartment" },
        { id: "c4-area",   label: "Packed in ten times the envelope's area" },
        { id: "c4-origin", label: "Examined the evidence for endosymbiosis" },
        { id: "c4-quiz",   label: "Answered the chamber 4 questions" }
      ] },
    { id: "lightrx", num: 5, phase: 3, title: "Light-dependent reactions",
      summary: "Drive electrons through photosystem II and I, split water, pump protons and make ATP and NADPH, step by step on the thylakoid membrane.",
      tags: ["Photolysis", "Electron transport", "ATP synthase"], anchor: "#ch-lightrx",
      checks: [{ id: "c5-flow", label: "Ran the whole electron transport chain" }, { id: "c5-jam", label: "Jammed the chain with PSII alone" }, { id: "c5-cyclic", label: "Balanced ATP with cyclic flow" }, { id: "c5-jag", label: "Made ATP in the dark" }, { id: "c5-quiz", label: "Answered the chamber 5 questions" }] },
    { id: "calvin", num: 6, phase: 3, title: "The Calvin cycle",
      summary: "Fix CO₂ with RuBisCO, reduce 3-PGA to G3P and regenerate RuBP. Count the carbons and the ATP and NADPH spent.",
      tags: ["Carbon fixation", "Reduction", "RuBP regeneration"], anchor: "#ch-calvin",
      checks: [{ id: "c6-turn", label: "Completed a full turn of the cycle" }, { id: "c6-hexose", label: "Exported enough G3P for one sugar" }, { id: "c6-overexport", label: "Stalled the cycle by over-exporting" }, { id: "c6-photoresp", label: "Compared photorespiration in hot and cool leaves" }, { id: "c6-quiz", label: "Answered the chamber 6 questions" }] },
    { id: "factors", num: 7, phase: 4, title: "Limiting factors lab",
      summary: "Run virtual experiments: change light intensity, CO₂ concentration and temperature, count oxygen bubbles and plot your own graphs.",
      tags: ["Experiment", "Graphs", "Limiting factors"], anchor: "#ch-factors",
      checks: [{ id: "c7-light", label: "Measured how light affects the rate" }, { id: "c7-co2", label: "Measured how CO₂ affects the rate" }, { id: "c7-temp", label: "Found the best temperature" }, { id: "c7-quiz", label: "Answered the chamber 7 questions" }] },
    { id: "review", num: 8, phase: 4, title: "Check your understanding",
      summary: "Conceptual questions that tie the whole journey together, with feedback on every answer.",
      tags: ["Assessment"], anchor: "#ch-review",
      checks: [{ id: "c8-carbon", label: "Traced a carbon atom from air to phloem" }, { id: "c8-oxygen", label: "Traced an oxygen atom from water to air" }, { id: "c8-final", label: "Completed the final challenge" }] }
  ];
  C.forEach(c => PS.progress.registerChamber(c));

  /* Real photographs (all freely licensed, stored locally for offline use).
     Credits are rendered in the footer and under each photo. */
  PS.MEDIA = {
    hero: {
      src: "assets/img/hero-sunlit-leaves.jpg",
      alt: "Sunlight shining through guava leaves",
      credit: "Guava leaves in sunlight, by מינוזיג, CC0", url: "https://commons.wikimedia.org/wiki/File:Guava_leaves_sunlight.jpg"
    },
    leaf: {
      src: "assets/img/leaf-backlit.jpg",
      alt: "A green leaf lit from behind, showing its midrib and network of veins",
      credit: "Leaf, by Jon Sullivan, public domain", url: "https://commons.wikimedia.org/wiki/File:Leaf_1_web.jpg"
    },
    veins: {
      src: "assets/img/leaf-veins.jpg",
      alt: "Close-up of the branching veins of a leaf lit from behind",
      credit: "Close-up of plant veins, by Chris Rycroft, CC BY 2.0", url: "https://commons.wikimedia.org/wiki/File:Close-up_of_plant_veins_-_Flickr_-_chris.rycroft.jpg"
    },
    section: {
      src: "assets/img/leaf-cross-section.jpg",
      alt: "Light micrograph of a cross-section through a privet (Ligustrum) leaf, showing the epidermis, palisade and spongy mesophyll and the midrib vein",
      credit: "Mesophytic dicot leaf of Ligustrum, Berkshire Community College Bioscience Image Library, CC0", url: "https://commons.wikimedia.org/wiki/File:Angiosperm_Morphology_The_Mesophytic_Dicotyledonous_Leaf_of_Ligustrum_(36845190976).jpg"
    },
    stoma: {
      src: "assets/img/stoma-sem.jpg",
      alt: "Coloured scanning electron micrograph of a single stoma on a tomato leaf, with two guard cells around a pore",
      credit: "Tomato leaf stomate (colourised SEM), by Photohound, public domain", url: "https://commons.wikimedia.org/wiki/File:Tomato_leaf_stomate_1-color.jpg"
    },
    cells: {
      src: "assets/img/leaf-cells-chloroplasts.jpg",
      alt: "Light micrograph of moss leaf cells packed with green chloroplasts",
      credit: "Plagiomnium affine leaf cells, by Kristian Peters (Fabelfroh), CC BY-SA 3.0", url: "https://commons.wikimedia.org/wiki/File:Plagiomnium_affine_laminazellen.jpeg"
    }
  };
})(window.PS);
