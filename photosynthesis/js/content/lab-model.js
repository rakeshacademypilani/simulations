/* =====================================================================
   Pondweed (Elodea) photosynthesis model, shared by chamber 7's lab and
   chamber 8's figure. Rates are in bubbles per minute (net O₂ release).

   Light:  relative intensity L = 100 × (10/d)²   (inverse-square law)
           light-limited rate  J = 60 · I / (I + 400),  I = 15 × L
   Carbon: Calvin-cycle capacity Vc = 60 · q(T) · (c + 0.01)/(c + 0.13)
           c = hydrogencarbonate %, 0.01 = CO₂ dissolved from the air
   Co-limitation: the smaller root of θP² − (J + Vc)P + J·Vc = 0, θ = 0.95
           (behaves like Blackman's "minimum" but bends smoothly)
   Temperature: q(T) = 2^((T − 25)/10)  (Q₁₀ = 2 for enzyme reactions)
           heat damage h(T) = 1/(1 + e^((T − 36)/2.5)), scaled to 1 at 25 °C
   Respiration uses O₂: R = 3 · q(T)
   Net rate = gross × h − R; no bubbles form below zero.
   ===================================================================== */
(function (PS) {
  "use strict";
  const HCO3 = [0, 0.05, 0.1, 0.2, 0.5, 1.0];        // % NaHCO₃ steps for the slider
  const q = T => Math.pow(2, (T - 25) / 10);
  const h = T => (1 / (1 + Math.exp((T - 36) / 2.5))) / (1 / (1 + Math.exp((25 - 36) / 2.5)));
  const lightRel = d => 100 * Math.pow(10 / d, 2);
  function parts(d, c, T) {
    const I = 15 * lightRel(d);
    const J = 60 * I / (I + 400);
    const Vc = 60 * q(T) * (c + 0.01) / (c + 0.13);
    const th = 0.95, s = J + Vc;
    const P = (s - Math.sqrt(s * s - 4 * th * J * Vc)) / (2 * th);
    return { J, Vc, gross: P * h(T), R: 3 * q(T), heat: h(T) };
  }
  function rate(d, c, T) { const p = parts(d, c, T); return Math.max(0, p.gross - p.R); }
  /* What limits the rate now? */
  function limiting(d, c, T) {
    const p = parts(d, c, T);
    if (T >= 35) return "heat";
    if (p.J < 0.8 * p.Vc) return "light";
    if (p.Vc < 0.8 * p.J) return T <= 15 ? "cold" : "co2";
    return "both";
  }
  PS.lab = { HCO3, lightRel, rate, parts, limiting };
})(window.PS);
