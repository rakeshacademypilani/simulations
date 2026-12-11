/* =====================================================================
   Chamber 3 · 3.1 Follow the molecules through a real leaf section.
   Routes are drawn over the privet micrograph (coordinates in % of the
   image), one step per tissue, each with how the molecule moves.
   ===================================================================== */
(function (PS) {
  "use strict";
  const { $, el } = PS;
  const IW = 1920, IH = 1082;    // micrograph size in pixels

  const ROUTES = [
    { id: "co2", name: "Carbon dioxide", label: "CO₂", color: "#e8eee9",
      pts: [[22, 97], [22, 79], [16, 62], [13, 46], [19, 29]], at: [0, 1, 3, 4],
      steps: [
        { t: "Outside air", d: "Air under the leaf contains about 0.04% CO₂." },
        { t: "Through a stoma", d: "It enters through an open stoma in the lower epidermis, by diffusion." },
        { t: "Air spaces of the spongy mesophyll", d: "It diffuses through the network of air spaces, which reaches almost every cell." },
        { t: "Into a palisade cell", d: "It dissolves in the thin film of water on the cell wall and diffuses into the cell and its chloroplasts. There the Calvin cycle fixes it." }
      ] },
    { id: "h2o", name: "Water", label: "H₂O", color: "#8fb7ff",
      pts: [[54, 45], [44, 37], [31, 30], [20, 27], [15, 52], [22, 79], [22, 97]], at: [0, 2, 3, 4, 5],
      steps: [
        { t: "Xylem of a vein", d: "Water arrives from the roots in the xylem, pulled up the plant as water evaporates from the leaves." },
        { t: "Through the mesophyll", d: "It moves out of the vein and from cell to cell, through the cells and along their walls." },
        { t: "A palisade cell", d: "A small fraction is split in the chloroplasts (photolysis), supplying electrons and releasing O₂." },
        { t: "Evaporates into the air spaces", d: "Most of it evaporates from the wet cell walls into the air spaces as water vapour." },
        { t: "Out through a stoma", d: "Water vapour diffuses out through the stomata: transpiration. Well over 90% of the water a plant takes up is lost this way." }
      ] },
    { id: "o2", name: "Oxygen", label: "O₂", color: "#93ecf0",
      pts: [[20, 27], [15, 50], [21, 78], [22, 97]], at: [0, 1, 2],
      steps: [
        { t: "Made in a palisade cell", d: "O₂ is released inside the chloroplasts when water is split in the light-dependent reactions." },
        { t: "Into the air spaces", d: "It diffuses out of the cell into the air spaces (some is used by the cell's own respiration)." },
        { t: "Out through a stoma", d: "It diffuses out of the leaf through the stomata, from high to low concentration." }
      ] },
    { id: "suc", name: "Sugar (sucrose)", label: "sucrose", color: "#c8ecb4",
      pts: [[20, 27], [32, 32], [45, 49], [54, 60]], at: [0, 1, 3, null],
      steps: [
        { t: "Made in a palisade cell", d: "Sugar phosphate (G3P) exported from the chloroplast is turned into sucrose in the cytoplasm." },
        { t: "Cell to cell", d: "Sucrose passes from cell to cell towards the nearest vein." },
        { t: "Loaded into the phloem", d: "It is loaded into the phloem sieve tubes, often by active transport, which uses energy." },
        { t: "Carried away", d: "The phloem carries it to roots, fruits, seeds and growing tips: translocation." }
      ] }
  ];

  PS.module("leaf-routes", function () {
    const fig = $("#routeFigure"), picker = $("#routePicker"), list = $("#routeSteps");
    const task = PS.task($("#routesTask"), ROUTES.length);
    const seen = new Set(PS.store.get("routesSeen", []));
    task.set(seen.size);

    const photo = PS.photo("section", { caption: "Stained light micrograph of a privet leaf cross-section." });
    photo.classList.add("route-photo");
    const NS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("viewBox", `0 0 ${IW} ${IH}`); svg.setAttribute("class", "route-svg"); svg.setAttribute("aria-hidden", "true");
    photo.insertBefore(svg, photo.querySelector("figcaption"));
    fig.append(photo);
    // fixed landmarks
    const landmark = (x, y, txt) => {
      const g = document.createElementNS(NS, "g"); g.setAttribute("class", "route-landmark");
      const t = document.createElementNS(NS, "text"); t.setAttribute("x", x / 100 * IW); t.setAttribute("y", y / 100 * IH); t.textContent = txt;
      g.append(t); svg.append(g);
    };
    landmark(22, 87.5, "stoma (lower epidermis)"); landmark(60, 46, "xylem"); landmark(60, 61, "phloem"); landmark(4, 31, "palisade");
    const routeLayer = document.createElementNS(NS, "g"); svg.append(routeLayer);

    const P = ([x, y]) => [x / 100 * IW, y / 100 * IH];
    let anim = null;
    function show(r) {
      routeLayer.innerHTML = "";
      const pts = r.pts.map(P);
      const path = document.createElementNS(NS, "polyline");
      path.setAttribute("points", pts.map(p => p.join(",")).join(" "));
      path.setAttribute("class", "route-path"); path.style.stroke = r.color;
      routeLayer.append(path);
      const len = pts.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0);
      path.style.strokeDasharray = len; path.style.strokeDashoffset = PS.reducedMotion ? 0 : len;
      // distance along the route to each point, and to each step's point
      const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
      const stepAt = r.at.map(k => k === null ? cum[cum.length - 1] : cum[k]);
      // numbered step markers, placed where each step happens (none for a step that continues off the section)
      const marks = r.steps.map((s, i) => {
        if (r.at[i] === null) return null;
        const p = pts[r.at[i]];
        const g = document.createElementNS(NS, "g"); g.setAttribute("class", "route-mark");
        const c = document.createElementNS(NS, "circle"); c.setAttribute("cx", p[0]); c.setAttribute("cy", p[1]); c.setAttribute("r", 30); c.style.stroke = r.color;
        const t = document.createElementNS(NS, "text"); t.setAttribute("x", p[0]); t.setAttribute("y", p[1] + 11); t.textContent = i + 1;
        g.append(c, t); routeLayer.append(g); return g;
      });
      const dot = document.createElementNS(NS, "g"); dot.setAttribute("class", "route-dot");
      const dc = document.createElementNS(NS, "rect"); dc.setAttribute("rx", 26); dc.setAttribute("height", 52); dc.style.fill = r.color;
      const dt = document.createElementNS(NS, "text"); dt.textContent = r.label; dt.setAttribute("y", 36);
      dot.append(dc, dt); routeLayer.append(dot);
      const tw = Math.max(70, r.label.length * 26 + 30); dc.setAttribute("width", tw); dc.setAttribute("x", -tw / 2); dc.setAttribute("y", 0); dt.setAttribute("x", 0);

      list.innerHTML = "";
      const items = r.steps.map((s, i) => { const li = el("li", {}, [el("b", { text: s.t }), el("span", { text: s.d })]); list.append(li); return li; });

      // play: the dot travels the route; each step lights up as it is reached
      if (anim) cancelAnimationFrame(anim);
      const segs = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]));
      const total = PS.reducedMotion ? 0.01 : 1.1 * r.steps.length;
      const start = performance.now();
      const tick = now => {
        const f = Math.min(1, (now - start) / 1000 / total);
        let dist = f * len, k = 0;
        while (k < segs.length - 1 && dist > segs[k]) { dist -= segs[k]; k++; }
        const a = pts[k], b = pts[k + 1], u = segs[k] ? Math.min(1, dist / segs[k]) : 1;
        dot.setAttribute("transform", `translate(${a[0] + (b[0] - a[0]) * u},${a[1] + (b[1] - a[1]) * u - 70})`);
        path.style.strokeDashoffset = len * (1 - f);
        const travelled = f * len;
        items.forEach((li, i) => li.classList.toggle("is-on", travelled >= stepAt[i] - 1));
        marks.forEach((m, i) => m && m.classList.toggle("is-on", travelled >= stepAt[i] - 1));
        if (f < 1) anim = requestAnimationFrame(tick); else { items.forEach(li => li.classList.add("is-on")); marks.forEach(m => m && m.classList.add("is-on")); }
      };
      anim = requestAnimationFrame(tick);

      seen.add(r.id); PS.store.set("routesSeen", [...seen]); task.set(seen.size);
      if (seen.size >= ROUTES.length) PS.progress.done("c3-routes");
    }

    ROUTES.forEach(r => {
      const b = el("button", { class: "chip-toggle", "aria-pressed": "false" }, [el("i", { style: `background:${r.color}` }), el("span", { text: r.name })]);
      b.addEventListener("click", () => { [...picker.children].forEach(x => x.setAttribute("aria-pressed", String(x === b))); show(r); });
      picker.append(b);
    });
  });
})(window.PS);
