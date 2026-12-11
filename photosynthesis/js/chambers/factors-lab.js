/* =====================================================================
   Chamber 7 · Limiting factors lab: 7.1 the pondweed experiment,
   7.2 results table and graph, 7.3 quiz. Model: js/content/lab-model.js

   Simulated time runs 7.5× faster than real time (1 minute = 8 s).
   Bubbles are released at random (a Poisson process) at the model's
   mean rate, so repeated counts vary, as real ones do.
   ===================================================================== */
(function (PS) {
  "use strict";
  const { $, $$, el } = PS;
  const SPEED = 7.5;
  const COLORS = ["#f5c04e", "#52d2da", "#84c866", "#f08a5d", "#b59cf0", "#f37fb1"];

  PS.module("factors-lab", function () {
    const L = PS.lab;
    const canvas = $("#labCanvas"), narr = $("#labNarr"), countBtn = $("#countBtn");
    const dR = $("#distRange"), cR = $("#hco3Range"), tR = $("#labTempRange");
    const tasks = { light: PS.task($("#lightTask"), 1), co2: PS.task($("#co2Task"), 1), temp: PS.task($("#tempTask"), 1) };
    const IDS = { light: "c7-light", co2: "c7-co2", temp: "c7-temp" };
    Object.keys(tasks).forEach(k => tasks[k].set(PS.progress.isDone(IDS[k]) ? 1 : 0));

    let rows = PS.store.get("labRows", []);
    let nextId = rows.reduce((m, r) => Math.max(m, r.id), 0) + 1;
    const cond = () => ({ d: +dR.value, ci: +cR.value, c: L.HCO3[+cR.value], T: +tR.value });
    const bubbles = [];
    const run = { on: false, t: 0, n: 0 };
    let W = 0, H = 0, lastRow = null;

    /* ---- Controls --------------------------------------------------- */
    function showControls() {
      const k = cond();
      $("#distOut").textContent = k.d + " cm";
      $("#hco3Out").textContent = k.c + "% NaHCO₃";
      $("#labTempOut").textContent = k.T + " °C";
      $("#kLight").textContent = Math.round(L.lightRel(k.d));
      if (!run.on) narrate();
    }
    [dR, cR, tR].forEach(r => r.addEventListener("input", () => { lastRow = null; showControls(); }));

    countBtn.addEventListener("click", () => {
      if (run.on) return;
      Object.assign(run, { on: true, t: 0, n: 0 });
      [dR, cR, tR].forEach(r => { r.disabled = true; });
      countBtn.disabled = true; countBtn.textContent = "Counting…";
      narr.innerHTML = "<b>Counting.</b> Watch the cut end of the stem: every bubble released in the next minute is counted.";
    });
    function finish() {
      run.on = false;
      [dR, cR, tR].forEach(r => { r.disabled = false; });
      countBtn.disabled = false; countBtn.textContent = "Count for one minute";
      const k = cond();
      lastRow = { id: nextId++, d: k.d, ci: k.ci, T: k.T, n: run.n };
      rows.push(lastRow); save(); checkTasks(); narrate();
    }

    function narrate() {
      const k = cond(), lim = L.limiting(k.d, k.c, k.T), dpt = PS.depth();
      let n = lastRow ? `<b>${lastRow.n} bubbles in one minute</b> (reading ${lastRow.id}). ` : "";
      if (L.rate(k.d, k.c, k.T) < 0.3) n += "Almost no bubbles: the plant makes so little oxygen that respiration uses it up, or it dissolves in the water. ";
      if (dpt === "explore") {
        n += { light: "Light is holding the rate back here: try moving the lamp closer.", co2: "More light would not help much now; the plant is short of carbon dioxide.", cold: "It is cold, so the plant's enzymes work slowly.", heat: "It is too hot: the plant's enzymes are being damaged.", both: "Light and carbon dioxide are both close to holding the rate back." }[lim];
      } else {
        n += { light: "<b>Limiting factor: light.</b> More light would raise the rate; extra CO₂ would barely change it.",
          co2: "<b>Limiting factor: CO₂.</b> The light reactions could go faster, but the Calvin cycle cannot use their ATP and NADPH any quicker. Moving the lamp closer will hardly help.",
          cold: "<b>Limiting factor: temperature.</b> At low temperature the Calvin cycle's enzymes, such as RuBisCO, work slowly.",
          heat: "<b>Too hot.</b> Above about 35 °C enzymes start to denature and membranes are damaged, so the rate falls, and respiration (which uses O₂) keeps rising.",
          both: "<b>Co-limited.</b> Light and CO₂ are both close to limiting: raising either gives a small increase." }[lim];
        if (dpt === "master") n += ` Model: light-limited ${L.parts(k.d, k.c, k.T).J.toFixed(0)}, Calvin capacity ${L.parts(k.d, k.c, k.T).Vc.toFixed(0)}, respiration ${L.parts(k.d, k.c, k.T).R.toFixed(1)} bubbles/min.`;
      }
      narr.innerHTML = n;
    }

    /* ---- Tasks: look for a controlled series in the results ---------- */
    function series(vary) {           // group rows whose other two variables match
      const g = {};
      rows.forEach(r => {
        const key = vary === "light" ? `${r.ci}|${r.T}` : vary === "hco3" ? `${r.d}|${r.T}` : `${r.d}|${r.ci}`;
        (g[key] = g[key] || []).push(r);
      });
      return Object.values(g);
    }
    function checkTasks() {
      const uniq = (a, f) => [...new Set(a.map(f))];
      if (series("light").some(s => { const ds = uniq(s, r => r.d); return ds.length >= 4 && Math.max(...ds) - Math.min(...ds) >= 30; }) && PS.progress.done("c7-light")) tasks.light.set(1);
      if (series("hco3").some(s => uniq(s, r => r.ci).length >= 3) && PS.progress.done("c7-co2")) tasks.co2.set(1);
      if (series("temp").some(s => { const ts = uniq(s, r => r.T); return ts.length >= 4 && Math.max(...ts) >= 35 && Math.min(...ts) <= 20; }) && PS.progress.done("c7-temp")) tasks.temp.set(1);
    }

    /* ---- Apparatus canvas ------------------------------------------- */
    function txt(ctx, s, x, y, col, size, w, al) { ctx.fillStyle = col; ctx.font = `${w || 700} ${size}px "Segoe UI", system-ui, sans-serif`; ctx.textAlign = al || "center"; ctx.textBaseline = "middle"; ctx.fillText(s, x, y); }
    function step(dt) {
      const sdt = dt * SPEED, k = cond(), r = L.rate(k.d, k.c, k.T);
      if (Math.random() < r / 60 * sdt) {
        bubbles.push({ y: 0, x: (Math.random() - 0.5) * 3, s: 3 + Math.random() * 2.6, v: 0.5 + Math.random() * 0.25 });
        if (run.on) run.n++;
      }
      for (let i = bubbles.length - 1; i >= 0; i--) { bubbles[i].y += bubbles[i].v * dt; if (bubbles[i].y > 1) bubbles.splice(i, 1); }
      if (run.on) {
        run.t += sdt;
        if (run.t >= 60) { run.t = 60; finish(); }
        $("#kClock").textContent = `0:${String(Math.floor(run.t)).padStart(2, "0")}`.replace("0:60", "1:00");
        $("#kBubbles").textContent = run.n;
      }
    }
    function draw(ctx) {
      const k = cond(), fs = Math.max(10, Math.min(13, W / 55));
      ctx.clearRect(0, 0, W, H);
      const tubeX = W * 0.8, pxPerCm = (tubeX - 50) / 62;
      const tankW = Math.min(16 * pxPerCm, W * 0.34), tankX = tubeX - tankW / 2, tankTop = H * 0.2, tankBot = H * 0.84;
      const lampX = tubeX - k.d * pxPerCm, lampY = H * 0.5;
      const rel = L.lightRel(k.d) / 100;
      // light beam
      const gr = ctx.createLinearGradient(lampX, 0, tubeX, 0);
      gr.addColorStop(0, "rgba(255,232,160,.35)"); gr.addColorStop(1, `rgba(255,232,160,${0.04 + 0.18 * rel})`);
      ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(lampX + 14, lampY - 16); ctx.lineTo(tubeX, lampY - 60 - k.d * 1.2); ctx.lineTo(tubeX, lampY + 60 + k.d * 1.2); ctx.lineTo(lampX + 14, lampY + 16); ctx.fill();
      // lamp
      ctx.fillStyle = "#3a3f45"; ctx.fillRect(lampX - 26, lampY - 22, 22, 44);
      ctx.beginPath(); ctx.arc(lampX, lampY, 15, 0, Math.PI * 2); ctx.fillStyle = "#fff3c4"; ctx.shadowColor = "#ffd34d"; ctx.shadowBlur = 24; ctx.fill(); ctx.shadowBlur = 0;
      ctx.fillStyle = "#2b2f33"; ctx.fillRect(lampX - 18, lampY + 22, 6, H * 0.84 - lampY - 22); ctx.fillRect(lampX - 34, H * 0.84, 38, 6);
      txt(ctx, "Lamp", lampX - 15, lampY - 36, "#f5c04e", fs, 800);
      // ruler
      const ry = H * 0.92;
      ctx.strokeStyle = "rgba(255,255,255,.35)"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(tubeX - 60 * pxPerCm, ry); ctx.lineTo(tubeX, ry); ctx.stroke();
      for (let cm = 0; cm <= 60; cm += 5) { const x = tubeX - cm * pxPerCm; ctx.beginPath(); ctx.moveTo(x, ry - (cm % 10 ? 3 : 6)); ctx.lineTo(x, ry); ctx.stroke(); if (cm % 10 === 0) txt(ctx, String(cm), x, ry + 10, "rgba(255,255,255,.5)", fs - 3, 600); }
      ctx.fillStyle = "#f5c04e"; ctx.beginPath(); ctx.moveTo(lampX, ry - 2); ctx.lineTo(lampX - 5, ry - 10); ctx.lineTo(lampX + 5, ry - 10); ctx.fill();
      txt(ctx, `d = ${k.d} cm`, (lampX + tubeX) / 2, ry - 16, "rgba(255,255,255,.75)", fs - 1, 700);
      // water bath
      const warm = PS.clamp((k.T - 5) / 40, 0, 1);
      ctx.fillStyle = `rgba(${Math.round(70 + 150 * warm)},${Math.round(140 - 20 * warm)},${Math.round(200 - 120 * warm)},0.16)`;
      ctx.fillRect(tankX, tankTop + 14, tankW, tankBot - tankTop - 14);
      ctx.strokeStyle = "rgba(200,230,255,.45)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(tankX, tankTop); ctx.lineTo(tankX, tankBot); ctx.lineTo(tankX + tankW, tankBot); ctx.lineTo(tankX + tankW, tankTop); ctx.stroke();
      txt(ctx, "Water bath", tankX, tankTop - 10, "rgba(200,230,255,.8)", fs - 1, 800, "left");
      // thermometer
      const narrow = tankW < 110, thx = narrow ? tankX + tankW + 12 : tankX + tankW - 14, thTop = tankTop - 4, thBot = tankBot - 16;
      ctx.fillStyle = "rgba(255,255,255,.12)"; ctx.fillRect(thx - 3, thTop, 6, thBot - thTop);
      const lvl = thBot - (thBot - thTop) * (k.T / 50);
      ctx.fillStyle = "#e0564a"; ctx.fillRect(thx - 2, lvl, 4, thBot - lvl); ctx.beginPath(); ctx.arc(thx, thBot + 4, 6, 0, Math.PI * 2); ctx.fill();
      if (narrow) txt(ctx, `${k.T}°C`, W - 4, thTop - 10, "#f3a37f", fs - 1, 800, "right");
      else txt(ctx, `${k.T} °C`, thx - 8, thTop + 6, "#f3a37f", fs - 1, 800, "right");
      // test tube with pondweed
      const tw = Math.max(26, tankW * 0.24), tTop = tankTop - 6, tBot = tankBot - 10;
      ctx.fillStyle = "rgba(150,200,230,.10)"; ctx.fillRect(tubeX - tw / 2, tTop + 26, tw, tBot - tTop - 26);
      ctx.strokeStyle = "rgba(220,240,255,.6)"; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(tubeX - tw / 2, tTop); ctx.lineTo(tubeX - tw / 2, tBot - tw / 2); ctx.arc(tubeX, tBot - tw / 2, tw / 2, Math.PI, 0, true); ctx.lineTo(tubeX + tw / 2, tTop); ctx.stroke();
      txt(ctx, `${k.c}% NaHCO₃`, tubeX, tBot + 14, "#93ecf0", fs - 2, 700);
      // Elodea sprig: stem with whorls of three leaves, cut end at the top
      const stTop = tTop + (tBot - tTop) * 0.5, stBot = tBot - 10;
      ctx.strokeStyle = "#4f9a3c"; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(tubeX, stTop); ctx.quadraticCurveTo(tubeX + 4, (stTop + stBot) / 2, tubeX - 2, stBot); ctx.stroke();
      for (let y = stTop + 8; y < stBot - 4; y += 11) {
        const a = (y / 7) % 1;
        [-1, 1].forEach(s => { ctx.fillStyle = s > 0 ? "#6fbf4f" : "#5aa83e"; ctx.beginPath(); ctx.ellipse(tubeX + s * 6, y + 2, 7, 2.4, s * (0.5 + a * 0.2), 0, Math.PI * 2); ctx.fill(); });
        ctx.fillStyle = "#7ed05c"; ctx.beginPath(); ctx.ellipse(tubeX, y - 1, 2.2, 5, 0, 0, Math.PI * 2); ctx.fill();
      }
      txt(ctx, "cut end", tubeX + tw / 2 + 6, stTop, "rgba(255,255,255,.55)", fs - 3, 600, "left");
      // bubbles rising from the cut end to the surface
      const surf = tTop + 26;
      bubbles.forEach(b => { const y = stTop - 2 - (stTop - surf) * b.y; ctx.beginPath(); ctx.arc(tubeX + b.x, y, b.s, 0, Math.PI * 2); ctx.strokeStyle = "rgba(230,250,255,.9)"; ctx.lineWidth = 1; ctx.stroke(); ctx.fillStyle = "rgba(230,250,255,.18)"; ctx.fill(); });
      txt(ctx, "O₂", tubeX, surf - 10, "rgba(200,240,255,.75)", fs - 1, 800);
      if (run.on) { ctx.strokeStyle = "#f5c04e"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(W * 0.12, H * 0.14, 16, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * run.t / 60); ctx.stroke(); txt(ctx, "1 min", W * 0.12, H * 0.14, "#f5c04e", fs - 3, 800); }
    }
    PS.canvasView(canvas, { animate: true, draw(ctx, w, h, dt) { W = w; H = h; if (dt) step(dt); draw(ctx); } });

    /* ---- 7.2 Results table and graph -------------------------------- */
    const tbody = $("#resultsTable tbody"), legend = $("#graphLegend");
    let xVar = "light", showModel = false;
    function save() { PS.store.set("labRows", rows); renderTable(); graph.request(); }
    function renderTable() {
      tbody.innerHTML = "";
      rows.forEach(r => tbody.append(el("tr", { class: r === lastRow ? "is-new" : "" }, [
        el("td", { text: r.id }), el("td", { text: r.d + " cm" }), el("td", { text: Math.round(L.lightRel(r.d)) }),
        el("td", { text: L.HCO3[r.ci] + "%" }), el("td", { text: r.T + " °C" }), el("td", {}, [el("b", { text: r.n })]),
        el("td", {}, [el("button", { class: "row-x", "aria-label": `Remove reading ${r.id}`, text: "×", onclick: () => { rows = rows.filter(x => x !== r); save(); } })])
      ])));
      $("#resultsEmpty").hidden = rows.length > 0;
      $("#clearResults").hidden = rows.length === 0;
      const wrap = $(".table-scroll"); wrap.scrollTop = wrap.scrollHeight;
    }
    $("#clearResults").addEventListener("click", () => { if (confirm("Delete all your readings?")) { rows = []; lastRow = null; save(); } });
    $$("#xVar [data-x]").forEach(b => b.addEventListener("click", () => {
      xVar = b.dataset.x; $$("#xVar [data-x]").forEach(x => x.setAttribute("aria-checked", String(x === b))); graph.request();
    }));
    $("#modelToggle").addEventListener("click", e => { showModel = !showModel; e.currentTarget.setAttribute("aria-pressed", String(showModel)); graph.request(); });

    const AX = {
      light: { min: 0, max: 100, ticks: [0, 20, 40, 60, 80, 100], label: "Relative light intensity (100 × (10/d)²)", of: r => L.lightRel(r.d) },
      hco3: { min: 0, max: 1, ticks: [0, 0.2, 0.4, 0.6, 0.8, 1], label: "Hydrogencarbonate concentration (%)", of: r => L.HCO3[r.ci] },
      temp: { min: 5, max: 45, ticks: [5, 15, 25, 35, 45], label: "Temperature (°C)", of: r => r.T }
    };
    function drawGraph(ctx, gw, gh) {
      const ax = AX[xVar], fs = Math.max(10, Math.min(12, gw / 55));
      ctx.clearRect(0, 0, gw, gh);
      const yMax = Math.max(50, Math.ceil((Math.max(0, ...rows.map(r => r.n)) + 5) / 10) * 10);
      const px = 48, py = 16, pw = gw - px - 16, ph = gh - py - 46;
      const X = v => px + (v - ax.min) / (ax.max - ax.min) * pw, Y = v => py + ph - v / yMax * ph;
      ctx.strokeStyle = "rgba(255,255,255,.1)"; ctx.lineWidth = 1;
      for (let v = 0; v <= yMax; v += 10) { ctx.beginPath(); ctx.moveTo(px, Y(v)); ctx.lineTo(px + pw, Y(v)); ctx.stroke(); txt(ctx, String(v), px - 6, Y(v), "rgba(255,255,255,.5)", fs - 1, 600, "right"); }
      ax.ticks.forEach(v => txt(ctx, String(v), X(v), py + ph + 12, "rgba(255,255,255,.5)", fs - 1, 600));
      txt(ctx, ax.label, px + pw / 2, gh - 10, "rgba(255,255,255,.75)", fs, 700);
      ctx.save(); ctx.translate(12, py + ph / 2); ctx.rotate(-Math.PI / 2); txt(ctx, "Bubbles per minute", 0, 0, "rgba(255,255,255,.75)", fs, 700); ctx.restore();
      const groups = series(xVar).sort((a, b) => b.length - a.length);
      legend.innerHTML = "";
      groups.forEach((s, i) => {
        const col = COLORS[i % COLORS.length], r0 = s[0];
        const name = xVar === "light" ? `${L.HCO3[r0.ci]}% NaHCO₃, ${r0.T} °C` : xVar === "hco3" ? `Lamp ${r0.d} cm, ${r0.T} °C` : `Lamp ${r0.d} cm, ${L.HCO3[r0.ci]}% NaHCO₃`;
        if (s.length > 1) legend.append(el("span", {}, [el("i", { style: `background:${col}` }), el("span", { text: `${name} (${s.length})` })]));
        if (showModel && s.length > 1) {
          ctx.strokeStyle = col; ctx.globalAlpha = 0.45; ctx.setLineDash([5, 4]); ctx.lineWidth = 1.5; ctx.beginPath();
          for (let i2 = 0; i2 <= 80; i2++) {
            const v = ax.min + (ax.max - ax.min) * i2 / 80;
            const d = xVar === "light" ? 10 / Math.sqrt(Math.max(v, 0.5) / 100) : r0.d, c = xVar === "hco3" ? v : L.HCO3[r0.ci], T = xVar === "temp" ? v : r0.T;
            if (xVar === "light" && d > 80) continue;
            const y = Y(Math.min(yMax, L.rate(d, c, T)));
            ctx.lineTo(X(v), y);       // the first lineTo on an empty path acts as moveTo
          }
          ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1;
        }
        // average repeats at the same x, join the means, show every reading
        const byX = {};
        s.forEach(r => { const v = ax.of(r); (byX[v] = byX[v] || []).push(r.n); });
        const pts = Object.keys(byX).map(Number).sort((a, b) => a - b).map(v => [v, byX[v].reduce((a, b) => a + b, 0) / byX[v].length]);
        if (pts.length > 1) { ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.beginPath(); pts.forEach(([v, m], j) => j ? ctx.lineTo(X(v), Y(m)) : ctx.moveTo(X(v), Y(m))); ctx.stroke(); }
        ctx.globalAlpha = s.length > 1 || s[0] === lastRow ? 1 : 0.35;
        s.forEach(r => { ctx.beginPath(); ctx.arc(X(ax.of(r)), Y(r.n), r === lastRow ? 6 : 4.5, 0, Math.PI * 2); ctx.fillStyle = s.length > 1 ? col : "#cfd8d2"; ctx.fill(); ctx.strokeStyle = "#0c120e"; ctx.lineWidth = 1.5; ctx.stroke(); });
        ctx.globalAlpha = 1;
      });
      const singles = groups.filter(s => s.length === 1).length;
      if (singles) legend.append(el("span", {}, [el("i", { style: "background:#cfd8d2;opacity:.5" }), el("span", { text: `${singles} single reading${singles > 1 ? "s" : ""} (no matching readings to join)` })]));
      if (!rows.length) txt(ctx, "Your readings will appear here", px + pw / 2, py + ph / 2, "rgba(255,255,255,.35)", fs + 2, 700);
    }
    const graph = PS.canvasView($("#graphCanvas"), { animate: false, draw: drawGraph });

    PS.on("depth", () => { if (!run.on) narrate(); });
    showControls(); renderTable(); checkTasks();

    /* ---- 7.3 Quiz ------------------------------------------------------ */
    PS.quiz({ root: $("#quiz7"), task: $("#quiz7Task"), checkId: "c7-quiz", storeKey: "quiz7Answered", questions: [
      { q: "On a graph of rate against light intensity, the line rises and then levels off. Why does it level off?",
        o: ["Another factor, such as CO₂ concentration or temperature, has become limiting", "The plant has run out of chlorophyll", "Too much light stops photosynthesis", "The plant cannot make any more oxygen once it has enough"], a: 0,
        why: "On the rising part light limits the rate. On the flat part, more light makes no difference because something else, usually CO₂ or temperature, is now in shortest supply. Raising that factor lifts the plateau." },
      { q: "The lamp is moved from 10 cm to 20 cm from the pondweed. What happens to the light intensity reaching it?",
        o: ["It falls to a quarter", "It halves", "It stays the same", "It falls to a tenth"], a: 0,
        why: "Light intensity ∝ 1/d². Doubling the distance gives (1/2)² = 1/4 of the light." },
      { q: "A student moves a filament lamp closer and finds more bubbles. Why might this not be a fair test of light intensity?",
        o: ["The lamp also heats the water, so temperature changed as well as light", "Pondweed cannot detect light from a filament lamp", "Bubbles only form in the dark", "The CO₂ concentration doubles when the lamp is closer"], a: 0,
        why: "Two variables changed at once. A water bath or a cool LED lamp keeps the temperature constant, so only light changes." },
      { q: "Why does the rate fall steeply above about 35–40 °C?",
        o: ["Enzymes such as RuBisCO start to denature, and respiration keeps rising", "Warm water holds more CO₂", "The light reactions stop needing light", "The plant has made all the glucose it needs"], a: 0,
        why: "High temperature changes the shape of enzyme active sites and damages membranes, so gross photosynthesis falls, while respiration (which uses O₂) speeds up." },
      { q: "A greenhouse is warm and brightly lit, and brighter lamps no longer increase growth. What should the grower try next?",
        o: ["Raise the CO₂ concentration (for example to about 1000 ppm)", "Add even brighter lamps", "Lower the temperature to 5 °C", "Water the plants less"], a: 0,
        why: "If extra light gives no increase, light is no longer limiting. In a warm, bright greenhouse CO₂ is usually the limiting factor, so growers add CO₂, often by burning propane or from cylinders." }
    ] });
  });
})(window.PS);
