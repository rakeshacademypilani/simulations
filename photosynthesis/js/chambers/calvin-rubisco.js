/* =====================================================================
   Chamber 6 · 6.2 RuBisCO and photorespiration, and 6.3 quiz.

   Model (C₃ leaf, 21% O₂):
     Γ*(T)  = 42.75 · exp(37830 (Tk − 298.15) / (298.15 · R · Tk))  µmol mol⁻¹
              (Bernacchi et al. 2001, Plant Cell Environ 24:253)
     Cc     ≈ 0.65 × CO₂ in the air (stomatal + mesophyll draw-down)
     vo/vc  = 2 · Γ* ÷ Cc
   Each oxygenation releases ½ CO₂ in photorespiration, so per 100
   RuBisCO reactions: net CO₂ kept = vc − ½ vo. It is zero when
   Cc = Γ* (the compensation point) and negative below it.
   ===================================================================== */
(function (PS) {
  "use strict";
  const { $ } = PS;
  const R = 8.314;
  const gStar = T => 42.75 * Math.exp(37830 * (T + 273.15 - 298.15) / (298.15 * R * (T + 273.15)));
  function calc(ppm, T) {
    const phi = 2 * gStar(T) / (0.65 * ppm);
    const vc = 100 / (1 + phi), vo = 100 - vc;
    return { phi, vc, vo, lost: vo / 2, net: vc - vo / 2 };
  }
  PS.photoresp = calc;   // shared with the limiting-factors lab later

  PS.module("calvin-rubisco", function () {
    const canvas = $("#rubiscoCanvas"), narr = $("#rubiscoNarr");
    const co2 = $("#co2Range"), temp = $("#tempRange");
    const task = PS.task($("#prTask"), 2);
    const seen = PS.store.get("prSeen", { hot: false, cool: false });
    const cnt = () => (seen.hot ? 1 : 0) + (seen.cool ? 1 : 0);
    task.set(cnt());
    let W = 0, H = 0;

    function read() { return { ppm: +co2.value, T: +temp.value }; }
    function update() {
      const { ppm, T } = read(), c = calc(ppm, T);
      $("#co2Out").textContent = ppm + " ppm"; $("#tempOut").textContent = T + " °C";
      $("#kVc").textContent = Math.round(c.vc); $("#kVo").textContent = Math.round(c.vo);
      $("#kLost").textContent = c.lost.toFixed(0); $("#kNet").textContent = c.net.toFixed(0);
      let s = null;
      if (T >= 35 && ppm <= 250) s = "hot"; else if (T <= 20 && ppm >= 700) s = "cool";
      if (s && !seen[s]) { seen[s] = true; PS.store.set("prSeen", seen); task.set(cnt()); if (seen.hot && seen.cool) PS.progress.done("c6-photoresp"); }
      const ex = PS.depth() === "explore", m = PS.depth() === "master";
      let n;
      if (c.net < 0) n = `<b>Net loss!</b> RuBisCO grabs O₂ in ${Math.round(c.vo)} of every 100 reactions, and photorespiration releases more CO₂ than is fixed. Below this CO₂ level (the compensation point) the leaf cannot gain carbon at all.`;
      else if (c.vo >= 30) n = `<b>Lots of mistakes.</b> ${Math.round(c.vo)} of every 100 reactions use O₂ instead of CO₂. ` + (ex ? "Heat and low CO₂ make RuBisCO's mistake much more common, so the plant wastes a lot of its effort." : "Hot leaves and low CO₂ favour oxygenation: CO₂ becomes less soluble relative to O₂ and RuBisCO's preference for CO₂ falls as temperature rises. On a hot, dry day stomata also close, so CO₂ inside the leaf falls further.");
      else if (c.vo <= 12) n = `<b>Few mistakes.</b> Only ${Math.round(c.vo)} in 100 reactions use O₂. ` + (ex ? "Cool air and plenty of CO₂ let RuBisCO work well. This is why some greenhouses add extra CO₂." : "Plenty of CO₂ outcompetes O₂ at RuBisCO's active site. This is why greenhouse growers enrich the air with CO₂, and why rising atmospheric CO₂ raises photosynthesis in many C₃ crops.");
      else n = `<b>About ${Math.round(c.vo)} in 100</b> reactions use O₂, and ${c.lost.toFixed(0)} CO₂ are lost again. ` + (ex ? "Try making the leaf hotter and lowering the CO₂, then the opposite." : "For a C₃ leaf at 25 °C in today's air (about 420 ppm), roughly a quarter of RuBisCO reactions are oxygenations.");
      if (m) n += ` Here Γ* = ${gStar(T).toFixed(0)} µmol mol⁻¹, C<sub>c</sub> ≈ ${Math.round(0.65 * ppm)}, v<sub>o</sub>/v<sub>c</sub> = ${c.phi.toFixed(2)}.`;
      narr.innerHTML = n;
      view.request();
    }

    function txt(ctx, s, x, y, col, size, w, al, base) { ctx.fillStyle = col; ctx.font = `${w || 700} ${size}px "Segoe UI", system-ui, sans-serif`; ctx.textAlign = al || "center"; ctx.textBaseline = base || "middle"; ctx.fillText(s, x, y); }
    function draw(ctx) {
      const { ppm, T } = read(), c = calc(ppm, T), fs = Math.max(10, Math.min(13, W / 52));
      ctx.clearRect(0, 0, W, H);
      // 1. stacked bar: what 100 RuBisCO reactions do
      const bx = 16, by = 70, bw = W - 32, bh = 26;
      txt(ctx, "100 reactions by RuBisCO", bx, 56, "rgba(255,255,255,.75)", fs, 800, "left");
      const wc = bw * c.vc / 100;
      ctx.fillStyle = "#84c866"; ctx.fillRect(bx, by, wc, bh);
      ctx.fillStyle = "#f08a5d"; ctx.fillRect(bx + wc, by, bw - wc, bh);
      if (wc > 70) txt(ctx, `+ CO₂  ${Math.round(c.vc)}`, bx + 8, by + bh / 2, "#0c1a10", fs, 800, "left");
      if (bw - wc > 60) txt(ctx, `+ O₂  ${Math.round(c.vo)}`, bx + bw - 8, by + bh / 2, "#2a0e04", fs, 800, "right");
      // 2. chart: net CO₂ kept vs temperature, at three CO₂ levels plus the current one
      const px = 46, py = by + bh + 40, pw = W - px - 20, ph = H - py - 36;
      const X = t => px + (t - 15) / 25 * pw, Y = v => py + ph - (v + 20) / 120 * ph;
      ctx.strokeStyle = "rgba(255,255,255,.12)"; ctx.lineWidth = 1;
      [-20, 0, 20, 40, 60, 80, 100].forEach(v => { ctx.beginPath(); ctx.moveTo(px, Y(v)); ctx.lineTo(px + pw, Y(v)); ctx.stroke(); txt(ctx, String(v), px - 6, Y(v), "rgba(255,255,255,.5)", fs - 2, 600, "right"); });
      ctx.strokeStyle = "rgba(255,255,255,.4)"; ctx.beginPath(); ctx.moveTo(px, Y(0)); ctx.lineTo(px + pw, Y(0)); ctx.stroke();
      [15, 20, 25, 30, 35, 40].forEach(t => txt(ctx, t + "°", X(t), py + ph + 14, "rgba(255,255,255,.5)", fs - 2, 600));
      txt(ctx, "Net CO₂ kept per 100 reactions, against leaf temperature", px, py - 14, "rgba(255,255,255,.75)", fs - 1, 700, "left");
      const curve = (p, col, w, dash) => {
        ctx.strokeStyle = col; ctx.lineWidth = w; ctx.setLineDash(dash || []); ctx.beginPath();
        for (let t = 15; t <= 40.01; t += 0.5) { const v = PS.clamp(calc(p, t).net, -20, 100); t === 15 ? ctx.moveTo(X(t), Y(v)) : ctx.lineTo(X(t), Y(v)); }
        ctx.stroke(); ctx.setLineDash([]);
      };
      [[200, "200 ppm"], [1000, "1000 ppm"]].forEach(([p, l]) => { curve(p, "rgba(255,255,255,.25)", 1.2, [4, 4]); txt(ctx, l, X(40) - 4, Y(PS.clamp(calc(p, 40).net, -20, 100)) - 9, "rgba(255,255,255,.45)", fs - 2, 600, "right"); });
      curve(ppm, "#f5c04e", 2.5);
      const cxp = X(T), cyp = Y(PS.clamp(c.net, -20, 100));
      ctx.beginPath(); ctx.arc(cxp, cyp, 6, 0, Math.PI * 2); ctx.fillStyle = "#f5c04e"; ctx.fill(); ctx.strokeStyle = "#111"; ctx.lineWidth = 2; ctx.stroke();
      txt(ctx, `${ppm} ppm`, X(15) + 4, Y(PS.clamp(calc(ppm, 15).net, -20, 100)) - 10, "#f5c04e", fs - 1, 800, "left");
    }
    const view = PS.canvasView(canvas, { animate: false, draw(ctx, w, h) { W = w; H = h; draw(ctx); } });
    co2.addEventListener("input", update); temp.addEventListener("input", update);
    PS.on("depth", update);
    update();

    /* ---- 6.3 Quiz ------------------------------------------------------ */
    PS.quiz({ root: $("#quiz6"), task: $("#quiz6Task"), checkId: "c6-quiz", storeKey: "quiz6Answered", questions: [
      { q: "To export one G3P (3 carbons) and keep the cycle running, how many CO₂ must be fixed?",
        o: ["3, costing 9 ATP and 6 NADPH", "1, costing 3 ATP and 2 NADPH", "6, costing 18 ATP and 12 NADPH", "3, costing 6 ATP and 6 NADPH"], a: 0,
        why: "A G3P has 3 carbons, and every one came from CO₂. Reduction uses 6 ATP and 6 NADPH; regenerating 3 RuBP uses 3 more ATP." },
      { q: "Why can only one in six G3P molecules leave the cycle?",
        o: ["The other five (15 carbons) are needed to rebuild the three RuBP (15 carbons) that catch the next CO₂", "G3P is toxic outside the chloroplast", "The other five are broken down to release energy", "RuBisCO can only make one G3P at a time"], a: 0,
        why: "Export more and RuBP runs out, so the cycle stalls, exactly as in the simulation." },
      { q: "A plant moved from light into darkness keeps fixing CO₂ for only a short time. Why?",
        o: ["The cycle needs ATP and NADPH from the light reactions, and several of its enzymes are switched on by light", "The Calvin cycle only works at night", "CO₂ cannot enter leaves in the dark", "RuBisCO is destroyed in the dark"], a: 0,
        why: "\"Light-independent\" means no light is absorbed in the cycle itself, not that it runs without light. Once the ATP and NADPH run out, it stops." },
      { q: "On a hot, dry day a wheat plant (C₃) photosynthesises less, even in bright light. Which is the best explanation?",
        o: ["Stomata close, CO₂ inside the leaf falls, and at high temperature RuBisCO more often reacts with O₂, so photorespiration wastes fixed carbon", "Bright light destroys chlorophyll", "Heat makes RuBisCO stop reacting with anything", "Water is needed to make glucose, so the cycle runs out of water molecules"], a: 0,
        why: "Low CO₂ and high temperature both raise oxygenation by RuBisCO. C₄ plants like maize avoid this by concentrating CO₂ around RuBisCO." }
    ] });
  });
})(window.PS);
