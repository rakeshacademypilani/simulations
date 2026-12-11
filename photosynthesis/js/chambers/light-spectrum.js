/* =====================================================================
   Chamber 2 · 2.1 Absorption spectra explorer.
   Drag a wavelength probe across 400–700 nm and read how strongly each
   pigment absorbs it; switch on the action spectrum to compare.
   ===================================================================== */
(function (PS) {
  "use strict";
  const { $, el } = PS;

  PS.module("light-spectrum", function () {
    const S = PS.SPECTRA;
    const canvas = $("#specCanvas"), range = $("#specRange"), read = $("#specRead");
    const show = PS.store.get("specShow", { chla: true, chlb: true, car: true, action: false });
    let lambda = 550;

    const greenTask = PS.task($("#greenTask"), 1), peakTask = PS.task($("#peakTask"), 2), actionTask = PS.task($("#actionTask"), 1);
    const peaksSeen = new Set(PS.store.get("specPeaks", []));
    greenTask.set(PS.progress.isDone("c2-green") ? 1 : 0);
    peakTask.set(PS.progress.isDone("c2-peaks") ? 2 : peaksSeen.size);
    actionTask.set(PS.progress.isDone("c2-action") ? 1 : 0);

    /* Curve toggles */
    const curves = S.PIGMENTS.concat([{ id: "action", name: "Action spectrum", color: "#e8eee9", f: S.action, dashed: true }]);
    const tg = $("#specToggles");
    curves.forEach(c => {
      const b = el("button", { class: "chip-toggle", "aria-pressed": String(!!show[c.id]) }, [el("i", { style: `background:${c.color}` + (c.dashed ? ";background:none;border:2px dashed " + c.color : "") }), el("span", { text: c.name })]);
      b.addEventListener("click", () => {
        show[c.id] = !show[c.id]; b.setAttribute("aria-pressed", String(show[c.id]));
        PS.store.set("specShow", show); view.request(); render();
      });
      tg.append(b);
    });

    /* Chart geometry */
    const M = { l: 44, r: 16, t: 18, b: 52 };
    const X = (l, W) => M.l + (l - S.L0) / (S.L1 - S.L0) * (W - M.l - M.r);
    const Y = (v, H) => M.t + (1 - v) * (H - M.t - M.b);
    const L = (x, W) => PS.clamp(S.L0 + (x - M.l) / (W - M.l - M.r) * (S.L1 - S.L0), S.L0, S.L1);

    const view = PS.canvasView(canvas, {
      draw(ctx, W, H) {
        ctx.clearRect(0, 0, W, H);
        const fs = 11, x0 = X(S.L0, W), x1 = X(S.L1, W), yb = Y(0, H);
        // grid
        ctx.strokeStyle = "rgba(220,240,226,.07)"; ctx.lineWidth = 1;
        ctx.font = `500 ${fs}px "Cascadia Mono", Consolas, monospace`; ctx.fillStyle = "#7f9186"; ctx.textAlign = "right"; ctx.textBaseline = "middle";
        for (let v = 0; v <= 1.001; v += 0.25) { const y = Y(v, H); ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke(); ctx.fillText(Math.round(v * 100) + "%", x0 - 6, y); }
        ctx.textAlign = "center"; ctx.textBaseline = "top";
        for (let l = 400; l <= 700; l += 50) { const x = X(l, W); ctx.beginPath(); ctx.moveTo(x, M.t); ctx.lineTo(x, yb); ctx.stroke(); ctx.fillText(l, x, yb + 22); }
        ctx.fillText("wavelength (nm)", (x0 + x1) / 2, yb + 36);
        // spectrum band under the axis
        for (let x = Math.floor(x0); x < x1; x++) { ctx.fillStyle = S.rgb(L(x, W)); ctx.fillRect(x, yb + 4, 1.5, 14); }
        // curves
        curves.forEach(c => {
          if (!show[c.id]) return;
          ctx.beginPath();
          for (let l = S.L0; l <= S.L1; l += 1) { const x = X(l, W), y = Y(c.f(l), H); if (l === S.L0) ctx.moveTo(x, y); else ctx.lineTo(x, y); }
          ctx.strokeStyle = c.color; ctx.lineWidth = c.dashed ? 2 : 2.6; ctx.setLineDash(c.dashed ? [7, 5] : []); ctx.stroke(); ctx.setLineDash([]);
        });
        // probe
        const px = X(lambda, W);
        ctx.strokeStyle = "rgba(255,255,255,.75)"; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(px, M.t - 4); ctx.lineTo(px, yb + 18); ctx.stroke();
        ctx.fillStyle = S.rgb(lambda); ctx.beginPath(); ctx.arc(px, yb + 11, 9, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = "#fff"; ctx.lineWidth = 2; ctx.stroke();
        curves.forEach(c => { if (!show[c.id]) return; ctx.beginPath(); ctx.arc(px, Y(c.f(lambda), H), 4.5, 0, Math.PI * 2); ctx.fillStyle = c.color; ctx.fill(); ctx.strokeStyle = "#0a0d0c"; ctx.lineWidth = 1.5; ctx.stroke(); });
        // y label
        ctx.save(); ctx.translate(11, (M.t + yb) / 2); ctx.rotate(-Math.PI / 2); ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = "#7f9186";
        ctx.fillText(show.action && !show.chla && !show.chlb && !show.car ? "relative rate" : "relative absorption", 0, 0); ctx.restore();
      }
    });

    /* Readout */
    const pct = v => Math.round(v * 100) + "%";
    function verdict() {
      const a = S.chla(lambda), b = S.chlb(lambda), c = S.car(lambda), chl = Math.max(a, b);
      const name = S.colourName(lambda);
      if (chl > 0.5) return PS.pick({
        explore: `Chlorophyll soaks up ${name} light strongly. This light powers photosynthesis.`,
        understand: `Strongly absorbed by chlorophyll${a > b ? " a" : " b"}: ${name} light is used to drive photosynthesis.`,
        master: `Strong absorption by chlorophyll${a > b ? " a" : " b"} (${a > b ? "the " + (lambda < 550 ? "Soret" : "Qy") + " band" : "a main band"}). Energy absorbed here reaches the reaction centres.`
      });
      if (c > 0.4) return PS.pick({
        explore: `Chlorophyll a catches little of this ${name} light, but the orange carotenoids catch it and pass the energy on.`,
        understand: `Chlorophyll a absorbs little here, but carotenoids${b > 0.3 ? " and chlorophyll b" : ""} do: accessory pigments pass this energy on to chlorophyll a.`,
        master: `Absorbed mainly by carotenoids${b > 0.3 ? " and chlorophyll b" : ""}; the energy is transferred to reaction-centre chlorophyll a, so this light still drives photosynthesis.`
      });
      if (lambda > 685) return "Beyond about 690 nm even chlorophyll absorbs very little, so photosynthesis falls away (the “red drop”).";
      if (chl < 0.15 && c < 0.15) return PS.pick({
        explore: `Hardly any ${name} light is soaked up. It bounces off the leaf or passes through it, into your eyes. That is why leaves look green.`,
        understand: `Very little absorption: most ${name} light is reflected or transmitted. The light leaving a leaf is rich in green, so leaves look green.`,
        master: `Weak absorption by all pigments: green light is mostly reflected and transmitted, giving leaves their colour. In a thick leaf, though, green light scattered deep into the tissue is still partly absorbed and used.`
      });
      return `Moderate absorption of ${name} light.`;
    }
    function render() {
      read.innerHTML = "";
      const sw = el("div", { class: "spec-swatch" }, [el("i", { style: `background:${S.rgb(lambda)}` }), el("div", {}, [el("b", { text: lambda + " nm" }), el("span", { text: S.colourName(lambda) + " light" })])]);
      const rows = el("div", { class: "spec-rows" });
      curves.forEach(c => {
        if (!show[c.id]) return;
        const v = c.f(lambda);
        rows.append(el("div", { class: "gauge" }, [el("b", { text: c.short || "Action", style: `color:${c.color}` }), el("span", { class: "track" }, [el("i", { style: `width:${pct(v)};background:${c.color}` })]), el("span", { class: "v", text: pct(v) })]));
      });
      read.append(sw, rows, el("p", { class: "spec-verdict", text: verdict() }));
    }

    /* Discoveries */
    function check() {
      const a = S.chla(lambda), b = S.chlb(lambda);
      if (lambda >= 500 && lambda <= 585 && a < 0.1 && b < 0.1 && PS.progress.done("c2-green")) greenTask.set(1);
      S.peaks.chla.forEach(p => { if (Math.abs(lambda - p) <= 4 && !peaksSeen.has(p)) { peaksSeen.add(p); PS.store.set("specPeaks", [...peaksSeen]); peakTask.set(peaksSeen.size); if (peaksSeen.size >= 2) PS.progress.done("c2-peaks"); else PS.toast(`Chlorophyll a peak found at ${lambda} nm. Now find the other one.`); } });
      if (show.action && lambda >= 462 && lambda <= 505 && a < 0.12 && S.action(lambda) > 0.35 && PS.progress.done("c2-action")) actionTask.set(1);
    }
    function set(l) { lambda = Math.round(PS.clamp(l, S.L0, S.L1)); range.value = lambda; view.request(); render(); check(); }

    range.addEventListener("input", () => set(+range.value));
    let drag = false;
    const fromEvent = e => { const r = canvas.getBoundingClientRect(); set(L(e.clientX - r.left, r.width)); };
    canvas.addEventListener("pointerdown", e => { drag = true; canvas.setPointerCapture(e.pointerId); fromEvent(e); });
    canvas.addEventListener("pointermove", e => { if (drag) fromEvent(e); });
    canvas.addEventListener("pointerup", () => { drag = false; });
    canvas.style.touchAction = "pan-y"; canvas.style.cursor = "ew-resize";
    PS.on("depth", render);
    render();
  });
})(window.PS);
