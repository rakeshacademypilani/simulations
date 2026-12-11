/* =====================================================================
   Chamber 1 · 1.4 Scale journey (leaf → section → stoma → cells →
   chloroplast) and 1.5 the 3D chloroplast explorer.
   ===================================================================== */
(function (PS) {
  "use strict";
  const { $, $$, el } = PS;

  /* Sizes are typical values; "m" positions the marker on the log ruler. */
  const LEVELS = [
    { id: "leaf", name: "Leaf", size: "≈ 10 cm", m: 0.1, media: "leaf",
      title: "The leaf: a solar panel and a food factory",
      text: {
        explore: "A leaf is broad to catch light, and thin so gases can reach every cell. Its veins bring water and carry sugar away.",
        understand: "Leaves are adapted for photosynthesis: a large surface area, a thin blade, a network of veins, and pores called stomata for gas exchange.",
        master: "Leaf design is a trade-off: stomata must open to let CO₂ in, but water vapour escapes through them (transpiration). Plants constantly exchange water for carbon."
      } },
    { id: "section", name: "Leaf section", size: "≈ 0.3 mm thick", m: 3e-4, media: "section", fit: true,
      caption: "Real light micrograph of a stained section through a privet leaf. Tap the markers.",
      title: "Inside the leaf",
      text: {
        explore: "Slice a leaf across and look through a microscope: layers of cells full of green chloroplasts, with air spaces between them.",
        understand: "Under the upper epidermis is the palisade mesophyll: tall cells packed with chloroplasts, where most photosynthesis happens. Below it, the spongy mesophyll has air spaces that let CO₂ reach every cell. Veins bring water and carry sugar away.",
        master: "Palisade cells hold most of the leaf's chloroplasts and are elongated at right angles to the surface. The spongy layer gives a large, moist internal surface where CO₂ dissolves before diffusing into cells. Privet is a typical dicot leaf."
      },
      spots: [
        { x: 36, y: 19, name: "Upper epidermis", text: "A single layer of transparent cells, covered by a waxy cuticle, that protects the leaf and lets light straight through." },
        { x: 20, y: 24, name: "Palisade mesophyll", text: "Tall, tightly packed cells full of chloroplasts. Most of the leaf's photosynthesis happens here, close to the light." },
        { x: 12, y: 52, name: "Spongy mesophyll and air spaces", text: "Loosely packed cells with large air spaces. CO₂ from the stomata spreads through these spaces to every cell, and O₂ and water vapour move out." },
        { x: 88, y: 31, name: "Small vein", text: "A small vascular bundle, cut along its length. Fine veins like this run all through the leaf." },
        { x: 54, y: 45, name: "Xylem", text: "Rows of thick-walled tubes in the upper part of the vein. They bring water and minerals from the roots. Water is the raw material split in photosynthesis." },
        { x: 54, y: 60, name: "Phloem", text: "Living tubes on the lower side of the vein, below the xylem. They carry sugars, mainly sucrose, out of the leaf to the rest of the plant." },
        { x: 26, y: 77, name: "Lower epidermis", text: "The lower skin of the leaf. Most stomata, the pores that let CO₂ in, are found on this surface." }
      ] },
    { id: "stoma", name: "Stoma", size: "≈ 20–40 µm", m: 3.5e-5, media: "stoma",
      caption: "Scanning electron micrograph of a tomato leaf. The green colour was added.",
      title: "A stoma: the leaf's doorway for gases",
      text: {
        explore: "Leaves take in air through tiny pores called stomata. Carbon dioxide gets in; oxygen and water vapour get out.",
        understand: "Each stoma is a pore between two guard cells that can open and close it. Most stomata are on the lower surface. They usually open in the light, so CO₂ can enter for photosynthesis.",
        master: "Guard cells open the pore by taking up K⁺ ions and water, swelling and bending apart. When water is short they close, which saves water but also cuts the CO₂ supply: one reason drought reduces photosynthesis."
      } },
    { id: "cells", name: "Cells", size: "cells ≈ 30 µm", m: 3e-5, media: "cells",
      caption: "Leaf cells of a moss (Plagiomnium affine). A moss leaf is only one cell thick, so its chloroplasts can be seen without cutting a section.",
      title: "Cells packed with chloroplasts",
      text: {
        explore: "Each green disc is a chloroplast, the tiny structure where photosynthesis happens. One cell can hold dozens of them.",
        understand: "Photosynthesising cells contain many chloroplasts, often dozens per cell. Each is about 5 µm long. They can move around inside the cell to make the best use of the light.",
        master: "Chloroplasts move in response to light: in dim light they spread across the cell faces to catch more; in very bright light they line up along the side walls, reducing damage. The movement is driven by the cytoskeleton."
      } },
    { id: "chloroplast", name: "Chloroplast", size: "≈ 5 µm long", m: 5e-6, media: "cells", zoom: true,
      title: "Beyond the light microscope",
      text: {
        explore: "To see inside a chloroplast you need an electron microscope. Inside are stacks of green membranes that catch light, surrounded by fluid where sugar is made.",
        understand: "The electron microscope reveals two outer membranes, stacks of thylakoids called grana, and the fluid stroma around them. Each part has its own job in photosynthesis.",
        master: "Structure and chemistry match: the light-dependent reactions run on the thylakoid membranes, and the Calvin cycle runs in the stroma. The thylakoid membrane separates the stroma from the lumen, which makes the proton gradient possible."
      } }
  ];
  const LOG_TOP = Math.log10(0.1), LOG_SPAN = 5;     // ruler: 10 cm … 1 µm

  PS.module("intro-scale", function () {
    const steps = $("#scaleSteps"), viewer = $("#scaleViewer"), text = $("#scaleText");
    const task = PS.task($("#scaleTask"), LEVELS.length);
    const seen = new Set(PS.store.get("scaleSeen", []));
    let cur = 0, spot = null;

    const layers = LEVELS.map((lv, i) => {
      const layer = el("div", { class: "scale-layer" + (lv.fit ? " fit-contain" : "") });
      if (lv.zoom) {
        // Zoom into one chloroplast of the cell photo, then hand over to the 3D model
        const fig = PS.photo(lv.media, { caption: false });
        fig.querySelector("img").style.cssText = "transform:scale(3.4);transform-origin:47% 58%;filter:blur(1.5px) saturate(1.1);";
        const cta = el("div", { style: "position:absolute;inset:0;display:grid;place-items:center;align-content:center;gap:14px;padding:24px;text-align:center;background:radial-gradient(60% 60% at 50% 50%,rgba(5,12,8,.35),rgba(5,12,8,.82));" }, [
          el("p", { style: "max-width:28rem;margin:0;color:#fff;font-size:1.05rem;line-height:1.6", text: "A light microscope cannot show what is inside a chloroplast: its internal membranes were discovered with the electron microscope." }),
          el("a", { class: "btn btn--primary", href: "#s-chloroplast", text: "Step inside the 3D chloroplast" })
        ]);
        layer.append(fig, cta);
      } else {
        const fig = PS.photo(lv.media, { caption: lv.caption || false });
        layer.append(fig);
        if (lv.spots) {
          fig.classList.add("fit");
          lv.spots.forEach(s => {
            const b = el("button", { class: "hotspot", style: `left:${s.x}%;top:${s.y}%`, "aria-label": s.name });
            b.addEventListener("click", () => { spot = s; $$(".hotspot", fig).forEach(x => x.setAttribute("aria-expanded", String(x === b))); b.classList.add("is-seen"); renderText(); });
            fig.append(b);
          });
        }
      }
      viewer.append(layer);
      return layer;
    });

    // The micrograph keeps its own shape so its markers stay on the right cells
    const AR = 1920 / 1082;
    function fitSection() {
      const fig = layers[1].querySelector(".photo");
      const vw = viewer.clientWidth, vh = viewer.clientHeight;
      let w = vw, h = vw / AR; if (h > vh) { h = vh; w = vh * AR; }
      fig.style.cssText = `position:absolute;left:${(vw - w) / 2}px;top:${(vh - h) / 2}px;width:${w}px;height:${h}px;inset:auto;border-radius:0;border:0;background:#eef0ec`;
    }
    if ("ResizeObserver" in window) new ResizeObserver(fitSection).observe(viewer); else window.addEventListener("resize", fitSection);

    const stepBtns = LEVELS.map((lv, i) => {
      const b = el("button", { "aria-label": `${lv.name}, ${lv.size}` }, [el("b", { text: lv.name }), el("span", { text: lv.size })]);
      b.addEventListener("click", () => go(i));
      if (seen.has(lv.id)) b.classList.add("is-seen");
      steps.append(b);
      return b;
    });

    function renderText() {
      const lv = LEVELS[cur];
      text.innerHTML = "";
      text.append(
        el("span", { class: "overline", text: `Level ${cur + 1} of ${LEVELS.length}` }),
        el("h3", { text: lv.title }),
        el("span", { class: "scale-size", text: lv.size }),
        el("p", { style: "color:var(--text-2);margin:0", text: PS.pick(lv.text) })
      );
      if (lv.spots) {
        const card = el("div", { class: "info-card" + (spot ? "" : " is-empty"), "aria-live": "polite" });
        if (spot) card.append(el("h4", { text: spot.name }), el("p", { text: spot.text }));
        else card.textContent = "Tap a marker on the micrograph to name that tissue.";
        text.append(card);
      }
      const nav = el("div", { style: "display:flex;gap:8px;margin-top:4px" }, [
        el("button", { class: "btn btn--sm", text: "← Zoom out", disabled: cur === 0 ? "" : null, onclick: () => go(cur - 1) }),
        el("button", { class: "btn btn--sm btn--leaf", text: cur === LEVELS.length - 1 ? "Explore in 3D ↓" : "Zoom in →", onclick: () => cur === LEVELS.length - 1 ? $("#s-chloroplast").scrollIntoView({ behavior: PS.reducedMotion ? "auto" : "smooth" }) : go(cur + 1) })
      ]);
      text.append(nav);
    }
    function markSeen(i) {
      seen.add(LEVELS[i].id); PS.store.set("scaleSeen", [...seen]);
      stepBtns[i].classList.add("is-seen");
      task.set(seen.size);
      if (seen.size >= LEVELS.length) PS.progress.done("c1-scale");
    }
    function go(i, initial) {
      i = PS.clamp(i, 0, LEVELS.length - 1);
      // the level you leave counts as visited (the first one only once you move on)
      if (!initial && i !== cur) markSeen(cur);
      if (!initial) markSeen(i);
      cur = i; spot = null;
      layers.forEach((l, k) => { l.classList.toggle("is-current", k === i); l.classList.toggle("is-past", k < i); l.setAttribute("aria-hidden", String(k !== i)); });
      stepBtns.forEach((b, k) => { if (k === i) b.setAttribute("aria-current", "step"); else b.removeAttribute("aria-current"); });
      const lv = LEVELS[i];
      const f = PS.clamp((LOG_TOP - Math.log10(lv.m)) / LOG_SPAN, 0, 1);
      $("#rulerMarker").style.left = (f * 100).toFixed(1) + "%";
      // keep the label inside the ruler at both ends
      $("#rulerMarker b").style.transform = `translateX(${((0.5 - f) * 100).toFixed(0)}%)`;
      $("#rulerText").textContent = lv.size;
      renderText();
      if (i === 1) fitSection();
    }
    task.set(seen.size);
    go(0, true);
    PS.on("depth", renderText);
  });

  /* ---------------- 1.5 Chloroplast explorer ---------------- */
  PS.module("intro-chloroplast", function () {
    const host = $("#chlHost"), info = $("#chlInfo"), list = $("#parts");
    const task = PS.task($("#partsTask"), 6);
    const seen = new Set(PS.store.get("partsSeen", []));
    let selected = null, inst = null;

    const btns = {};
    PS.CHLOROPLAST_PARTS.forEach(p => {
      const b = el("button", { "aria-pressed": "false" }, [el("i", { style: `background:${p.color}` }), el("span", { text: p.name })]);
      if (seen.has(p.id)) b.classList.add("is-seen");
      b.addEventListener("click", () => select(p.id));
      list.append(b); btns[p.id] = b;
    });

    function render() {
      if (!selected) return;
      const p = PS.CHLOROPLAST_PARTS.find(x => x.id === selected);
      info.classList.remove("is-empty");
      info.innerHTML = "";
      const meta = el("div", { class: "meta" });
      if (p.stage === "light") meta.append(el("span", { class: "tag tag--light", text: "Light-dependent reactions" }));
      if (p.stage === "calvin") meta.append(el("span", { class: "tag tag--calvin", text: "Calvin cycle" }));
      if (p.enlarged) meta.append(el("span", { class: "tag tag--sci", text: "Drawn enlarged" }));
      info.append(meta, el("h4", { text: p.name }), el("p", { text: PS.pick(p.text) }));
    }
    function select(id) {
      selected = id;
      Object.keys(btns).forEach(k => btns[k].setAttribute("aria-pressed", String(k === id)));
      btns[id].classList.add("is-seen");
      seen.add(id); PS.store.set("partsSeen", [...seen]);
      task.set(seen.size);
      if (seen.size >= 6) PS.progress.done("c1-parts");
      if (inst) { inst.select(id); scene.kick && scene.kick(); }
      render();
    }
    task.set(seen.size);
    PS.on("depth", render);

    const scene = PS.SceneHost.mount(host, ctx => PS.scenes.chloroplast(ctx, { onPick: select }), {
      label: "Interactive 3D model of a chloroplast. Use the arrow keys to rotate and plus or minus to zoom.",
      loadingText: "Building the 3D chloroplast…"
    });
    const cutBtn = $("#cutBtn"), lblBtn = $("#lblBtn");
    scene.whenReady(i => {
      inst = i; if (selected) i.select(selected);
      // on a phone the labels would cover the model: start with them off (one tap brings them back)
      if (host.clientWidth < 480) { i.setLabels(false); lblBtn.setAttribute("aria-pressed", "false"); }
    });
    cutBtn.addEventListener("click", () => {
      const on = cutBtn.getAttribute("aria-pressed") !== "true";
      cutBtn.setAttribute("aria-pressed", String(on));
      if (inst) inst.setCutaway(on);
    });
    lblBtn.addEventListener("click", () => {
      const on = lblBtn.getAttribute("aria-pressed") !== "true";
      lblBtn.setAttribute("aria-pressed", String(on));
      if (inst) inst.setLabels(on);
    });
  });
})(window.PS);
