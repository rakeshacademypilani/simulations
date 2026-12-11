/* =====================================================================
   Chamber 2 · 2.2 Engelmann's experiment (1882), simulated.

   A Cladophora filament lies across the field. Light (none, white, or a
   prism spectrum) falls on it; each part of the filament releases O₂ in
   proportion to the action spectrum at that wavelength. O₂ spreads a short
   distance from the filament. Aerotactic bacteria take a biased random walk
   (Metropolis rule: moves up the O₂ gradient are more likely to be kept),
   so they gather where O₂ is highest. Nothing is scripted: the crowding
   emerges from the O₂ field, exactly the logic of Engelmann's reasoning.
   ===================================================================== */
(function (PS) {
  "use strict";
  const { $, $$ } = PS;

  PS.module("light-engelmann", function () {
    const S = PS.SPECTRA;
    const canvas = $("#engCanvas"), narr = $("#engNarr"), result = $("#engResult"), compareBtn = $("#engCompare");
    const task = PS.task($("#engTask"), 1);
    task.set(PS.progress.isDone("c2-engelmann") ? 1 : 0);

    let mode = "off", guess = null, specTime = 0, compare = false, revealed = false;
    const N = 340, bac = [];
    const rnd = Math.random;
    let W = 0, H = 0;
    const geo = () => ({ fx0: W * 0.05, fx1: W * 0.95, fy: H * 0.42, spread: H * 0.13, histTop: H * 0.74, histBot: H * 0.95 });
    const lamAt = x => { const g = geo(); return S.L0 + PS.clamp((x - g.fx0) / (g.fx1 - g.fx0), 0, 1) * (S.L1 - S.L0); };
    const o2x = x => mode === "spectrum" ? S.action(lamAt(x)) : mode === "white" ? 0.75 : 0;
    function field(x, y) {
      const g = geo();
      const inSpan = x >= g.fx0 - 6 && x <= g.fx1 + 6 ? 1 : 0.2;
      return 0.03 + o2x(PS.clamp(x, g.fx0, g.fx1)) * inSpan * Math.exp(-Math.abs(y - g.fy) / g.spread);
    }
    function seed() {
      bac.length = 0;
      for (let i = 0; i < N; i++) bac.push({ x: rnd() * W, y: 8 + rnd() * (H * 0.68 - 8), a: rnd() * Math.PI * 2 });
    }

    function step(dt) {
      const k = 4, s = 5 * dt * 60, yMax = H * 0.68;
      for (const b of bac) {
        // run-and-tumble: mostly keep heading, sometimes turn
        if (rnd() < 0.08) b.a += (rnd() - 0.5) * 2.4;
        const nx = b.x + Math.cos(b.a) * s * 0.6 + (rnd() - 0.5) * s, ny = b.y + Math.sin(b.a) * s * 0.6 + (rnd() - 0.5) * s;
        const ratio = Math.pow(field(nx, ny) / field(b.x, b.y), k);
        if (rnd() < ratio) { b.x = nx; b.y = ny; } else b.a += Math.PI * (0.5 + rnd() * 0.5);
        if (b.x < 2) { b.x = 2; b.a = Math.PI - b.a; } if (b.x > W - 2) { b.x = W - 2; b.a = Math.PI - b.a; }
        if (b.y < 4) { b.y = 4; b.a = -b.a; } if (b.y > yMax) { b.y = yMax; b.a = -b.a; }
      }
      if (mode === "spectrum") {
        specTime += dt;
        if (specTime > 6 && !revealed) reveal();
      }
    }

    function reveal() {
      revealed = true;
      const right = guess === "br";
      result.innerHTML = ""; result.classList.add("is-shown");
      result.append(PS.el("p", { html: guess
        ? (right ? "<strong>Your prediction was right.</strong> " : "<strong>Look again.</strong> ") + "The bacteria crowd in the violet–blue and the red, and avoid the green. These colours make the alga photosynthesise fastest."
        : "The bacteria crowd in the violet–blue and the red, and avoid the green. (Make a prediction next time before you look!)" }));
      if (guess && PS.progress.done("c2-engelmann")) task.set(1);
      narrate();
    }

    function narrate() {
      let t;
      if (mode === "off") t = PS.pick({
        explore: "<b>Dark.</b> Without light the alga cannot photosynthesise, so it makes no oxygen. The bacteria just wander about.",
        understand: "<b>Dark.</b> No light, no photosynthesis and no oxygen. The bacteria swim at random, with nothing to attract them.",
        master: "<b>Dark.</b> No photosynthetic O₂ evolution. (In fact the alga consumes a little O₂ by respiration, so there is no gradient to follow.) The bacteria show a random walk."
      });
      else if (mode === "white") t = PS.pick({
        explore: "<b>White light.</b> The whole alga photosynthesises and gives off oxygen, so the bacteria gather all along it.",
        understand: "<b>White light.</b> Every part of the filament is photosynthesising and releasing O₂, so the bacteria gather evenly along it. This is the control.",
        master: "<b>White light (control).</b> Uniform illumination gives uniform O₂ release along the filament, so aerotactic bacteria accumulate evenly. Any pattern under the spectrum must come from the colours, not the alga."
      });
      else t = PS.pick({
        explore: "<b>Spectrum.</b> Now each part of the alga gets a different colour. Watch where the bacteria go: they show which colours make the most oxygen." + (revealed ? " They crowd under the blue and red light." : ""),
        understand: "<b>Spectrum.</b> Each part of the filament receives a different wavelength. Bacteria collect where O₂ release is greatest." + (revealed ? " Their crowding traces out the action spectrum: high in violet–blue and red, low in green. Engelmann had measured an action spectrum using living bacteria as oxygen detectors." : ""),
        master: "<b>Spectrum.</b> O₂ release at each point of the filament is proportional to the rate of photosynthesis at that wavelength, and the aerotactic bacteria accumulate in proportion to the local O₂ concentration." + (revealed ? " Their distribution matches the action spectrum and, closely, the combined absorption of the chlorophylls and carotenoids: early evidence (1882) that light absorbed by these pigments drives O₂ evolution. (This simulation spreads the wavelengths evenly; a real prism spreads violet–blue more widely than red.)" : "")
      });
      narr.innerHTML = t;
    }

    function draw(ctx) {
      const g = geo();
      ctx.clearRect(0, 0, W, H);
      // light on the field
      if (mode === "spectrum") {
        for (let x = 0; x < W; x += 2) { ctx.fillStyle = S.rgb(lamAt(x)); ctx.globalAlpha = 0.16; ctx.fillRect(x, 0, 2, H * 0.7); }
        ctx.globalAlpha = 1;
      } else if (mode === "white") { ctx.fillStyle = "rgba(255,250,235,.09)"; ctx.fillRect(0, 0, W, H * 0.7); }
      // O₂ halo
      if (mode !== "off") for (let x = g.fx0; x < g.fx1; x += 3) {
        const o = o2x(x); if (o < 0.05) continue;
        const grad = ctx.createLinearGradient(0, g.fy - g.spread * 2, 0, g.fy + g.spread * 2);
        grad.addColorStop(0, "rgba(147,236,240,0)"); grad.addColorStop(0.5, `rgba(147,236,240,${0.16 * o})`); grad.addColorStop(1, "rgba(147,236,240,0)");
        ctx.fillStyle = grad; ctx.fillRect(x, g.fy - g.spread * 2, 3, g.spread * 4);
      }
      // filament: a chain of cylindrical cells
      const cells = 14, cw = (g.fx1 - g.fx0) / cells, ch = Math.max(14, H * 0.07);
      for (let i = 0; i < cells; i++) {
        const x = g.fx0 + i * cw + 1.5;
        ctx.fillStyle = "#2f7a3a"; ctx.strokeStyle = "rgba(190,240,190,.55)"; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, g.fy - ch / 2, cw - 3, ch, 5) : ctx.rect(x, g.fy - ch / 2, cw - 3, ch); ctx.fill(); ctx.stroke();
        // net-like chloroplast texture
        ctx.fillStyle = "rgba(120,200,110,.55)";
        for (let j = 0; j < 7; j++) { const cx = x + 4 + ((i * 37 + j * 23) % 100) / 100 * (cw - 11), cy = g.fy - ch / 2 + 3 + ((i * 53 + j * 31) % 100) / 100 * (ch - 6); ctx.beginPath(); ctx.arc(cx, cy, 1.8, 0, Math.PI * 2); ctx.fill(); }
      }
      // bacteria
      ctx.strokeStyle = "rgba(236,232,214,.85)"; ctx.lineWidth = 2; ctx.lineCap = "round";
      ctx.beginPath();
      for (const b of bac) { const dx = Math.cos(b.a) * 2.6, dy = Math.sin(b.a) * 2.6; ctx.moveTo(b.x - dx, b.y - dy); ctx.lineTo(b.x + dx, b.y + dy); }
      ctx.stroke();
      // histogram of bacteria near the filament, by wavelength
      const bins = 30, counts = new Array(bins).fill(0);
      for (const b of bac) if (Math.abs(b.y - g.fy) < g.spread * 1.4 && b.x >= g.fx0 && b.x <= g.fx1) counts[Math.min(bins - 1, Math.floor((b.x - g.fx0) / (g.fx1 - g.fx0) * bins))]++;
      const maxC = Math.max(6, ...counts), bw = (g.fx1 - g.fx0) / bins, hh = g.histBot - g.histTop;
      ctx.fillStyle = "rgba(255,255,255,.03)"; ctx.fillRect(g.fx0, g.histTop, g.fx1 - g.fx0, hh);
      counts.forEach((c, i) => {
        const x = g.fx0 + i * bw, h = c / maxC * hh;
        ctx.fillStyle = mode === "spectrum" ? S.rgb(lamAt(x + bw / 2)) : "rgba(232,238,233,.5)";
        ctx.globalAlpha = 0.85; ctx.fillRect(x + 1, g.histBot - h, bw - 2, h); ctx.globalAlpha = 1;
      });
      if (compare && mode === "spectrum") {
        ctx.beginPath();
        for (let x = g.fx0; x <= g.fx1; x += 2) { const y = g.histBot - S.action(lamAt(x)) * hh * 0.95; if (x === g.fx0) ctx.moveTo(x, y); else ctx.lineTo(x, y); }
        ctx.strokeStyle = "#fff"; ctx.setLineDash([6, 4]); ctx.lineWidth = 1.8; ctx.stroke(); ctx.setLineDash([]);
      }
      ctx.font = `600 11px "Segoe UI", system-ui, sans-serif`; ctx.fillStyle = "#a8b8ad"; ctx.textBaseline = "bottom"; ctx.textAlign = "left";
      ctx.fillText("Bacteria next to the alga" + (compare && mode === "spectrum" ? "  ·  dashed: action spectrum" : ""), g.fx0, g.histTop - 4);
      if (mode === "spectrum") { ctx.textAlign = "left"; ctx.fillText("400 nm", g.fx0, H - 1); ctx.textAlign = "right"; ctx.fillText("700 nm", g.fx1, H - 1); }
    }

    const view = PS.canvasView(canvas, {
      animate: true,
      draw(ctx, w, h, dt) {
        if (w !== W || h !== H) { const first = !W; W = w; H = h; if (first) seed(); }
        if (dt) step(dt);
        draw(ctx);
      }
    });

    /* Controls */
    const modeBtns = $$("#engMode [data-mode]");
    modeBtns.forEach(b => b.addEventListener("click", () => {
      mode = b.dataset.mode;
      modeBtns.forEach(x => x.setAttribute("aria-checked", String(x === b)));
      if (mode !== "spectrum") specTime = 0;
      narrate();
    }));
    $$("#engPredict [data-guess]").forEach(b => b.addEventListener("click", () => {
      guess = b.dataset.guess;
      $$("#engPredict [data-guess]").forEach(x => x.setAttribute("aria-pressed", String(x === b)));
      result.textContent = "Prediction saved. Now shine the spectrum on the alga and wait a few seconds.";
      result.classList.add("is-shown");
      if (revealed) { revealed = false; specTime = Math.min(specTime, 5); }
    }));
    compareBtn.addEventListener("click", () => { compare = !compare; compareBtn.setAttribute("aria-pressed", String(compare)); });
    PS.on("depth", narrate);
    narrate();
    void view;
  });
})(window.PS);
