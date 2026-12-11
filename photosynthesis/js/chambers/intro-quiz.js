/* =====================================================================
   Chamber 1 · 1.6 Checkpoint: conceptual questions with explanations.
   ===================================================================== */
(function (PS) {
  "use strict";
  const { $, el } = PS;

  const QUESTIONS = [
    { q: "Why are most leaves broad and thin?",
      o: ["To catch more light and let gases reach every cell quickly", "To store more water", "To make the plant heavier and more stable", "To stop insects from eating them"], a: 0,
      why: "A broad blade has a large surface area for absorbing light. Being thin keeps the distance CO₂ must diffuse from the stomata to the mesophyll cells very short." },
    { q: "A plant is given water made with heavy oxygen (¹⁸O). Where does the ¹⁸O turn up first?",
      o: ["In the oxygen gas released", "In the glucose", "In the carbon dioxide", "Nowhere, because water is not used"], a: 0,
      why: "Water is split in the light-dependent reactions (photolysis) and its oxygen is released as O₂. This is exactly what Ruben and Kamen found in 1941." },
    { q: "A plant in bright light is suddenly given no CO₂. What happens?",
      o: ["The Calvin cycle stops, and then the light-dependent reactions slow down too", "Photosynthesis carries on at the same rate", "Only the light-dependent reactions stop", "The plant makes more glucose"], a: 0,
      why: "Without CO₂ the Calvin cycle cannot run, so ATP and NADPH are no longer used. NADP⁺ runs out, electrons have nowhere to go, and the light-dependent reactions slow down. Try it in the two-stage model above." },
    { q: "Which sugar does the Calvin cycle actually produce, from which the plant builds glucose, sucrose and starch?",
      o: ["G3P, a 3-carbon sugar phosphate", "Glucose, directly", "Sucrose, directly", "RuBP, a 5-carbon sugar"], a: 0,
      why: "The Calvin cycle exports G3P (glyceraldehyde 3-phosphate). RuBP is regenerated and stays in the cycle. The equation's C₆H₁₂O₆ is shorthand for the carbohydrate built from G3P." }
  ];

  PS.module("intro-quiz", function () {
    PS.quiz({ root: $("#quiz"), task: $("#quizTask"), checkId: "c1-quiz", storeKey: "quizAnswered", questions: QUESTIONS });
  });
})(window.PS);
