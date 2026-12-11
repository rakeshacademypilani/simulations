/* =====================================================================
   Chamber 3 · 3.2 Stomata simulator, and 3.3 quiz.

   Model (speeded up; real stomata take minutes to respond):
   - The "signal" sets a target opening: light → open; dark → nearly shut;
     drought (abscisic acid, ABA) → shut, whatever the light.
   - K⁺ ions follow the signal first; water follows the ions by osmosis,
     so guard-cell turgor (and the pore) lags behind the ions.
   - CO₂ entry for photosynthesis needs an open pore AND light; water
     vapour escapes in proportion to the pore whenever it is open.
   ===================================================================== */
(function (PS) {
  "use strict";
  const { $, el } = PS;

  PS.module("leaf-stomata", function () {
    const canvas = $("#stomaCanvas"), narr = $("#stomaNarr");
    const swL = $("#swStomaLight"), swW = $("#swWater");
    const openTask = PS.task($("#openTask"), 1), droughtTask = PS.task($("#droughtTask"), 1);
    openTask.set(PS.progress.isDone("c3-open") ? 1 : 0);
    droughtTask.set(PS.progress.isDone("c3-drought") ? 1 : 0);
    $("#stomaPhoto").append(PS.photo("stoma", { caption: "A real stoma (tomato leaf, SEM, colour added). The two guard cells are about 20–30 µm long." }));

    const S = { light: false, water: true, K: 0.1, ap: 0.1, droughtFrom: null };
    const gas = [];
    let W = 0, H = 0;

    function target() { return !S.water ? 0.05 : S.light ? 1 : 0.1; }
    function step(dt) {
      S.K += (target() - S.K) * Math.min(1, dt / 1.1);
      S.ap += (S.K - S.ap) * Math.min(1, dt / 1.7);
      const co2 = S.light ? S.ap : 0, h2o = S.ap;
      if (Math.random() < co2 * dt * 9) gas.push({ k: "co2", t: 0, x: (Math.random() - 0.5) * 0.5 });
      if (Math.random() < h2o * dt * 9) gas.push({ k: "h2o", t: 0, x: (Math.random() - 0.5) * 0.5 });
      for (let i = gas.length - 1; i >= 0; i--) { gas[i].t += dt / 1.6; if (gas[i].t >= 1) gas.splice(i, 1); }
      if (S.light && S.water && S.ap > 0.8 && PS.progress.done("c3-open")) openTask.set(1);
      if (S.light && !S.water && S.ap < 0.2 && PS.progress.done("c3-drought")) droughtTask.set(1);
    }

    /* Fixed "jigsaw" epidermal cells around the stoma */
    const cellSeeds = []; for (let i = 0; i < 22; i++) { const a = i * 2.399, r = 0.32 + (i % 5) * 0.12; cellSeeds.push([Math.cos(a) * r * 1.5, Math.sin(a) * r]); }

    function draw(ctx) {
      ctx.clearRect(0, 0, W, H);
      const cx = W / 2, cy = H * 0.52, Lp = Math.min(W * (W < 520 ? 0.27 : 0.2), H * 0.3);
      // epidermis background
      ctx.fillStyle = "#13231a"; ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = "rgba(160,210,170,.16)"; ctx.lineWidth = 1.5;
      cellSeeds.forEach(([sx, sy], i) => {
        const x = cx + sx * W * 0.5, y = cy + sy * H * 0.9, r = Lp * (0.55 + (i % 3) * 0.12);
        ctx.beginPath();
        for (let a = 0; a <= Math.PI * 2 + 0.01; a += Math.PI / 9) { const w = r * (1 + 0.12 * Math.sin(a * 4 + i)); ctx.lineTo(x + Math.cos(a) * w * 1.3, y + Math.sin(a) * w * 0.8); }
        ctx.stroke();
      });
      // guard cells: two kidney shapes; pore half-width grows with turgor
      const wp = S.ap * Lp * 0.3, t = Lp * (0.46 + 0.08 * S.ap), Lo = Lp * 1.22;
      ctx.fillStyle = "#13231a"; ctx.beginPath(); ctx.ellipse(cx, cy, Lo + 10, wp + t + 10, 0, 0, Math.PI * 2); ctx.fill();
      [-1, 1].forEach(side => {
        ctx.beginPath();
        for (let i = 0; i <= 40; i++) { const a = Math.PI * i / 40, x = -Math.cos(a) * Lo, y = side * Math.sin(a) * (wp + t); ctx.lineTo(cx + x, cy + y); }
        for (let i = 40; i >= 0; i--) { const x = -Lp + 2 * Lp * i / 40, y = side * wp * Math.sqrt(Math.max(0, 1 - (x / Lp) * (x / Lp))); ctx.lineTo(cx + x, cy + y); }
        ctx.closePath();
        const g = ctx.createLinearGradient(0, cy - side * (wp + t), 0, cy);
        g.addColorStop(0, "#3f8f45"); g.addColorStop(1, "#5aae55");
        ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = "rgba(220,255,210,.6)"; ctx.lineWidth = 1.5; ctx.stroke();
        // thickened inner wall next to the pore
        ctx.beginPath();
        for (let i = 0; i <= 40; i++) { const x = -Lp + 2 * Lp * i / 40, y = side * (wp * Math.sqrt(Math.max(0, 1 - (x / Lp) * (x / Lp))) + 2); ctx.lineTo(cx + x, cy + y); }
        ctx.strokeStyle = "rgba(235,255,225,.75)"; ctx.lineWidth = 3.5; ctx.stroke();
        // chloroplasts (guard cells have them; other epidermal cells mostly do not)
        ctx.fillStyle = "rgba(25,90,35,.9)";
        for (let i = 0; i < 7; i++) { const f = -0.7 + i * 0.23, x = cx + f * Lp, ym = wp * Math.sqrt(Math.max(0, 1 - f * f)) + t * 0.55 * Math.sqrt(Math.max(0, 1 - (f * Lp / Lo) ** 2)); ctx.beginPath(); ctx.ellipse(x, cy + side * ym, 5, 3.4, 0, 0, Math.PI * 2); ctx.fill(); }
        // K⁺ ions
        const n = Math.round(4 + S.K * 16);
        ctx.fillStyle = "#f5c04e"; ctx.font = `700 9px "Segoe UI", system-ui, sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
        for (let i = 0; i < n; i++) { const f = -0.82 + (i / Math.max(1, n - 1)) * 1.64, x = cx + f * Lp * 0.98, ym = wp * Math.sqrt(Math.max(0, 1 - f * f)) + t * (0.25 + 0.5 * ((i * 7) % 5) / 5) * Math.sqrt(Math.max(0, 1 - (f * Lp / Lo) ** 2)); ctx.fillText("K⁺", x, cy + side * ym); }
      });
      // pore
      ctx.fillStyle = "#020604"; ctx.beginPath();
      for (let i = 0; i <= 40; i++) { const x = -Lp + 2 * Lp * i / 40; ctx.lineTo(cx + x, cy - wp * Math.sqrt(Math.max(0, 1 - (x / Lp) ** 2))); }
      for (let i = 40; i >= 0; i--) { const x = -Lp + 2 * Lp * i / 40; ctx.lineTo(cx + x, cy + wp * Math.sqrt(Math.max(0, 1 - (x / Lp) ** 2))); }
      ctx.fill();
      // gases through the pore: CO₂ drawn coming in (moving to the pore and shrinking), H₂O leaving
      ctx.font = `700 11px "Segoe UI", system-ui, sans-serif`;
      gas.forEach(g => {
        const p = g.t, a = Math.min(1, Math.min(p, 1 - p) * 6);
        let x, y;
        if (g.k === "co2") { x = cx + g.x * Lp - (1 - p) * Lp * 1.4; y = cy - (1 - p) * H * 0.38; }
        else { x = cx + g.x * Lp + p * Lp * 1.4; y = cy - p * H * 0.38; }
        ctx.globalAlpha = a; ctx.fillStyle = g.k === "co2" ? "#e8eee9" : "#9cc4ff"; ctx.fillText(g.k === "co2" ? "CO₂" : "H₂O", x, y);
      });
      ctx.globalAlpha = 1;
      // labels
      ctx.font = `600 11px "Segoe UI", system-ui, sans-serif`; ctx.fillStyle = "#a8b8ad"; ctx.textAlign = "left";
      ctx.fillText("guard cell", cx + Lo * 0.55, cy - wp - t - 12);
      ctx.fillText(S.ap > 0.25 ? "pore (open)" : "pore (closed)", cx + Lp + 22, cy);
      ctx.textAlign = "right"; ctx.fillText("K⁺ = potassium ions", W - 12, H - 12);
      if (!S.light) { ctx.fillStyle = "rgba(0,0,20,.35)"; ctx.fillRect(0, 0, W, H); }
    }

    const g = id => $("#" + id), pct = v => Math.round(v * 100) + "%";
    let lastN = "";
    function readouts() {
      const co2 = S.light ? S.ap : 0, ps = S.light ? Math.min(1, S.ap * 1.2) : 0;
      g("gPore").style.width = pct(S.ap); g("vPore").textContent = (S.ap * 10).toFixed(1) + " µm";
      g("gCO2in").style.width = pct(co2); g("vCO2in").textContent = pct(co2);
      g("gH2Oout").style.width = pct(S.ap); g("vH2Oout").textContent = pct(S.ap);
      g("gPS").style.width = pct(ps); g("vPS").textContent = pct(ps);
      narrate();
    }
    function narrate() {
      let n;
      const opening = S.K > S.ap + 0.08, closing = S.K < S.ap - 0.08;
      if (S.light && S.water) n = PS.pick({
        explore: opening ? "<b>Morning.</b> Light tells the guard cells to open. They take in water, swell and bend apart, opening the pore." : "<b>Open.</b> CO₂ flows in for photosynthesis. The price: water vapour escapes through the same pore.",
        understand: opening ? "<b>Light: opening.</b> Guard cells pump in potassium ions (K⁺). Water follows by osmosis, the cells swell (become turgid) and, because their inner walls are thicker, they bow apart and open the pore." : "<b>Open.</b> CO₂ diffuses in and photosynthesis runs fast. Water vapour diffuses out at the same time: transpiration is the cost of taking in CO₂.",
        master: opening ? "<b>Light: opening.</b> Blue light activates H⁺-ATPases in the guard-cell membrane. The membrane hyperpolarises, K⁺ enters through channels (with Cl⁻ and malate²⁻), water potential falls, water enters by osmosis, and radially arranged cellulose microfibrils make the turgid cells bow apart." : "<b>Open.</b> Stomatal conductance is high: CO₂ supply to RuBisCO is good, but transpiration is high too. A leaf can lose hundreds of water molecules for every CO₂ it fixes."
      });
      else if (S.light && !S.water) n = PS.pick({
        explore: "<b>Drought.</b> The plant is short of water, so the guard cells close the pore to save it, even though it is daytime. Less CO₂ gets in, so photosynthesis slows down.",
        understand: "<b>Drought.</b> Roots send a hormone, abscisic acid (ABA). Guard cells lose K⁺ and water, become flaccid and close the pore. Water is saved, but CO₂ can no longer enter, so photosynthesis slows even in bright light.",
        master: "<b>Drought.</b> ABA triggers Ca²⁺ signalling in guard cells, opening anion channels and K⁺ efflux channels. Turgor falls and the pore closes. CO₂ inside the leaf falls, RuBisCO is CO₂-limited and photosynthesis drops: a direct trade-off between carbon gain and water loss."
      });
      else if (!S.light && S.water) n = closing ? "<b>Dusk.</b> Without light the guard cells lose K⁺ and water, and the pore closes." : PS.pick({
        explore: "<b>Night.</b> No light means no photosynthesis, so the leaf has no need for CO₂. The stomata stay almost shut, saving water.",
        understand: "<b>Night.</b> Without light there is no photosynthesis, so there is no point letting CO₂ in. Stomata stay nearly closed, which saves water.",
        master: "<b>Night.</b> With no light-driven H⁺ pumping, guard cells stay flaccid. (Some desert plants, CAM plants, do the opposite: they open at night and store CO₂ as malic acid to save water.)"
      });
      else n = "<b>Night and drought.</b> Every signal says close: the stoma stays shut.";
      if (n !== lastN) { narr.innerHTML = n; lastN = n; }
    }

    PS.canvasView(canvas, {
      animate: true,
      draw(ctx, w, h, dt) { W = w; H = h; if (dt) step(dt); draw(ctx); readouts(); }
    });
    function toggle(btn, key) {
      btn.addEventListener("click", () => { S[key] = !S[key]; btn.setAttribute("aria-checked", String(S[key])); lastN = ""; });
    }
    toggle(swL, "light"); toggle(swW, "water");
    PS.on("depth", () => { lastN = ""; narrate(); });
    readouts();
  });

  /* ---------------- 3.3 Checkpoint ---------------- */
  PS.module("leaf-quiz", function () {
    PS.quiz({ root: $("#quiz3"), task: $("#quiz3Task"), checkId: "c3-quiz", storeKey: "quiz3Answered", questions: [
      { q: "Why do most leaves have more stomata on their lower surface?",
        o: ["The lower surface is shaded and cooler, so less water evaporates through them", "CO₂ is heavier than air, so it collects under the leaf", "The lower surface gets more light", "Rain would wash stomata off the upper surface"], a: 0,
        why: "Stomata are where water is lost. On the shaded, cooler lower surface less water evaporates through them, while CO₂ can still diffuse in." },
      { q: "On a hot, dry afternoon a plant closes its stomata. What happens to photosynthesis?",
        o: ["It slows down, because less CO₂ can enter the leaf", "It speeds up, because the leaf keeps more water", "It does not change, because light is still bright", "It stops completely, because O₂ cannot get in"], a: 0,
        why: "Closing stomata saves water but also cuts off the CO₂ supply. With less CO₂ reaching the chloroplasts, the Calvin cycle slows, even in bright light." },
      { q: "Why does the palisade layer hold most of a leaf's chloroplasts?",
        o: ["It is just below the upper surface, where light is brightest", "It is closest to the stomata", "It is where water enters the leaf", "It has the largest air spaces"], a: 0,
        why: "Light comes mainly from above and is absorbed as it passes down through the leaf. Tall, tightly packed palisade cells near the top catch the most of it." },
      { q: "What happens to most of the water that reaches a leaf through the xylem?",
        o: ["It evaporates into the air spaces and leaves through the stomata", "It is split to release oxygen", "It is stored in the vacuoles of the leaf cells", "It is turned into glucose"], a: 0,
        why: "Well over 90% is lost by transpiration. Only a small fraction (around 1%) is used in photosynthesis. Transpiration also pulls water up the xylem and cools the leaf." }
    ] });
  });
})(window.PS);
