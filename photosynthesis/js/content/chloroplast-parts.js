/* =====================================================================
   Chloroplast structures: names, colours, stage and text at three depths.
   Shared by the Phase 1 chloroplast preview and the full Chamber 4 later.
   stage: "light" (light-dependent reactions), "calvin" (Calvin cycle) or null.
   ===================================================================== */
(function (PS) {
  "use strict";
  PS.CHLOROPLAST_PARTS = [
    { id: "outer", name: "Outer membrane", color: "#8fd07a", stage: null,
      text: {
        explore: "The outer skin of the chloroplast. Small molecules pass through it easily.",
        understand: "The outer membrane is a smooth phospholipid bilayer. Channel proteins (porins) in it let ions and small molecules cross freely.",
        master: "Channel proteins make the outer membrane permeable to ions and small metabolites, so the inner membrane, not the outer, is the real barrier. Together the two membranes form the chloroplast envelope, one of the clues that chloroplasts descend from an engulfed cyanobacterium (endosymbiosis)."
      } },
    { id: "inner", name: "Inner membrane", color: "#5fae4e", stage: null,
      text: {
        explore: "A second membrane just inside the first. It controls what goes in and out.",
        understand: "The inner membrane is selectively permeable. Transport proteins move particular substances in and out, such as the sugar phosphates made in the Calvin cycle.",
        master: "The inner membrane carries specific translocators. The triose phosphate/phosphate translocator exports triose phosphate (G3P and its isomer) to the cytosol in exchange for inorganic phosphate; the cytosol then builds sucrose for export to the rest of the plant."
      } },
    { id: "ims", name: "Intermembrane space", color: "#b9d9a8", stage: null,
      text: {
        explore: "A very thin gap between the two membranes.",
        understand: "The narrow space, only about 10–20 nanometres wide, between the outer and inner membranes.",
        master: "Unlike a mitochondrion, the chloroplast does not build its proton gradient across the inner envelope. Its gradient is built across the thylakoid membrane instead, from the stroma into the thylakoid lumen."
      } },
    { id: "stroma", name: "Stroma", color: "#3d7d3f", stage: "calvin",
      text: {
        explore: "The thick fluid that fills the chloroplast. Here carbon dioxide is turned into sugar.",
        understand: "The stroma is the gel-like fluid around the thylakoids. It holds the enzymes of the Calvin cycle, including RuBisCO, which fixes carbon dioxide.",
        master: "The stroma contains RuBisCO (probably the most abundant protein on Earth) and the other Calvin cycle enzymes, plus chloroplast DNA and 70S ribosomes. ATP and NADPH made on the thylakoid membranes are used here to reduce CO₂ to G3P."
      } },
    { id: "thylakoid", name: "Thylakoid", color: "#2f9a46", stage: "light",
      text: {
        explore: "Flat green sacs inside the chloroplast. Their walls hold the chlorophyll that catches light.",
        understand: "Thylakoids are flattened membrane sacs. Their membranes hold chlorophyll and the proteins of the light-dependent reactions: two photosystems, electron carriers and ATP synthase.",
        master: "The thylakoid membrane contains photosystem II, the cytochrome b₆f complex, photosystem I and ATP synthase. Electron flow from water to NADP⁺ pumps H⁺ into the lumen; H⁺ flowing back out through ATP synthase makes ATP on the stroma side."
      } },
    { id: "lumen", name: "Thylakoid lumen", color: "#7fe0a0", stage: "light",
      text: {
        explore: "The space inside each thylakoid. Water is split here, and that is where the oxygen comes from.",
        understand: "The lumen is the space inside a thylakoid. Water is split on this side of the membrane, releasing oxygen gas and hydrogen ions (H⁺).",
        master: "The oxygen-evolving complex of photosystem II splits water on the lumen side: 2H₂O → 4H⁺ + 4e⁻ + O₂. H⁺ builds up, so in the light the lumen becomes far more acidic than the stroma (roughly pH 5–6 against about pH 8). This gradient drives ATP synthase."
      } },
    { id: "granum", name: "Granum", color: "#36b259", stage: "light",
      text: {
        explore: "A stack of thylakoids, like a pile of coins.",
        understand: "A granum (plural: grana) is a stack of thylakoids. Stacking packs a large area of light-capturing membrane into a small space.",
        master: "A granum is usually about 0.3–0.6 µm across and holds typically 5–20 thylakoids. Photosystem II is concentrated in the stacked (appressed) membranes, while photosystem I and ATP synthase sit mainly in membranes that face the stroma."
      } },
    { id: "lamella", name: "Stroma lamella", color: "#56c46f", stage: "light",
      text: {
        explore: "Thin membrane bridges that join the stacks together.",
        understand: "Stroma lamellae (intergranal thylakoids) are unstacked membranes that link the grana, so all the thylakoids share one connected inner space.",
        master: "Stroma lamellae are rich in photosystem I and ATP synthase. These need direct contact with the stroma, where NADP⁺, ADP and phosphate are found."
      } },
    { id: "starch", name: "Starch grain", color: "#efe5cc", stage: "calvin",
      text: {
        explore: "A store of food. Some of the sugar the leaf makes is packed away here.",
        understand: "During the day some of the sugar made by the Calvin cycle is stored inside the chloroplast as starch grains.",
        master: "Starch is built inside the chloroplast from Calvin cycle products (via glucose 1-phosphate and ADP-glucose) during the day. At night it is broken down again to keep supplying sugar to the plant."
      } },
    { id: "globule", name: "Plastoglobulus", color: "#e6b13a", stage: null,
      text: {
        explore: "A tiny droplet of oil.",
        understand: "Plastoglobuli are small lipid droplets attached to the thylakoid membranes.",
        master: "Plastoglobuli store lipids such as plastoquinone and vitamin E (tocopherols), and help build, maintain and dismantle thylakoid membranes."
      } },
    { id: "ribosome", name: "Ribosomes", color: "#d6f0c4", stage: null, enlarged: true,
      text: {
        explore: "Tiny machines that build proteins. They are drawn much larger than they really are.",
        understand: "The chloroplast has its own small (70S) ribosomes, like those of bacteria, which make some of its proteins. They are drawn enlarged here.",
        master: "Chloroplast 70S ribosomes translate proteins coded by chloroplast DNA, such as the large subunit of RuBisCO. The small subunit is coded in the nucleus, made in the cytosol and imported. Drawn enlarged."
      } },
    { id: "dna", name: "Chloroplast DNA", color: "#52d2da", stage: null, enlarged: true,
      text: {
        explore: "The chloroplast has its own small loop of DNA (drawn enlarged).",
        understand: "Chloroplast DNA is a circular molecule, like bacterial DNA, carrying about 100–130 genes. It is drawn enlarged here.",
        master: "Each chloroplast holds many copies of its circular genome. Its own DNA and bacterial-type 70S ribosomes support the endosymbiotic theory: chloroplasts descend from cyanobacteria engulfed by an ancient eukaryotic cell. Drawn enlarged."
      } }
  ];
})(window.PS);
