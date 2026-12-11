/* =====================================================================
   Light and pigment data used by chamber 2 (and later chambers).

   Absorption curves are smooth fits built from the published peak
   positions of each pigment in organic solvent (acetone/ether):
     chlorophyll a  peaks ≈ 430 nm and 662 nm (red peak ≈ 0.8 of blue)
     chlorophyll b  peaks ≈ 453 nm and 642 nm (red peak ≈ 0.4 of blue)
     carotenoids    three bands ≈ 425, 450 and 478 nm, none above ≈ 520 nm
   Each curve is scaled to its own maximum (relative absorption).
   The action spectrum is the classic shape measured for green algae and
   aquatic plants: high in violet–blue and red, low but not zero in green,
   falling steeply above ≈ 690 nm ("red drop").
   ===================================================================== */
(function (PS) {
  "use strict";
  const G = (l, mu, s) => Math.exp(-((l - mu) * (l - mu)) / (2 * s * s));
  const raw = {
    chla: l => 0.96 * G(l, 431, 15) + 0.32 * G(l, 410, 12) + 0.8 * G(l, 662, 10.5) + 0.13 * G(l, 616, 13) + 0.05 * G(l, 578, 18),
    chlb: l => 1.0 * G(l, 455, 13) + 0.25 * G(l, 432, 12) + 0.39 * G(l, 643, 10) + 0.08 * G(l, 596, 14),
    car:  l => 0.62 * G(l, 425, 11) + 0.95 * G(l, 450, 12) + 0.82 * G(l, 478, 11) + 0.1 * G(l, 500, 10)
  };
  const L0 = 400, L1 = 700;
  const norm = f => { let m = 0; for (let l = L0; l <= L1; l++) m = Math.max(m, f(l)); return l => f(l) / m; };
  const chla = norm(raw.chla), chlb = norm(raw.chlb), car = norm(raw.car);
  // Action spectrum (rate of photosynthesis per unit of light, relative).
  // Measured in living cells, where chlorophyll absorbs further into the red
  // (≈ 675–680 nm) than in solvent, and per photon red light works about as
  // well as blue. Shoulder at 470–500 nm comes from chlorophyll b and carotenoids.
  const sig = x => 1 / (1 + Math.exp(-x));
  const action = norm(l =>
    0.9 * G(l, 437, 20) + 0.62 * G(l, 478, 16) +          // violet–blue
    1.0 * G(l, 676, 14) + 0.35 * G(l, 640, 16) +          // red
    0.22 * sig((l - 470) / 8) * sig((688 - l) / 5));      // low but real activity in green

  function peaks(f) {          // local maxima above 0.3, in nm
    const out = [];
    for (let l = L0 + 1; l < L1; l++) if (f(l) > 0.3 && f(l) >= f(l - 1) && f(l) > f(l + 1)) out.push(l);
    return out;
  }

  /* Approximate colour of a single wavelength (for display only). */
  function rgb(l) {
    let r = 0, g = 0, b = 0;
    if (l < 440) { r = -(l - 440) / 60; b = 1; }
    else if (l < 490) { g = (l - 440) / 50; b = 1; }
    else if (l < 510) { g = 1; b = -(l - 510) / 20; }
    else if (l < 580) { r = (l - 510) / 70; g = 1; }
    else if (l < 645) { r = 1; g = -(l - 645) / 65; }
    else { r = 1; }
    const f = l < 420 ? 0.3 + 0.7 * (l - 380) / 40 : l > 680 ? 0.3 + 0.7 * (750 - l) / 70 : 1;
    const c = v => Math.round(255 * Math.pow(Math.max(0, v * f), 0.8));
    return `rgb(${c(r)},${c(g)},${c(b)})`;
  }
  function colourName(l) {
    if (l < 450) return "violet";
    if (l < 495) return "blue";
    if (l < 520) return "cyan";
    if (l < 565) return "green";
    if (l < 590) return "yellow";
    if (l < 625) return "orange";
    return "red";
  }

  PS.SPECTRA = {
    L0, L1, chla, chlb, car, action, rgb, colourName,
    peaks: { chla: peaks(chla), chlb: peaks(chlb), car: peaks(car) },
    PIGMENTS: [
      { id: "chla", name: "Chlorophyll a", short: "Chl a", color: "#3fbf7a", f: chla },
      { id: "chlb", name: "Chlorophyll b", short: "Chl b", color: "#b6d45a", f: chlb },
      { id: "car", name: "Carotenoids", short: "Carot.", color: "#f5a442", f: car }
    ]
  };
})(window.PS);
