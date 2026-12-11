/* =====================================================================
   3D scene: a cut-away chloroplast.
   Units are micrometres (µm). Proportions follow typical land-plant
   chloroplasts: lens-shaped, about 5 µm long and 2 µm thick; grana about
   0.5 µm across. Ribosomes and DNA are far too small to see at this scale,
   so they are drawn enlarged and labelled as such.

   Used through PS.SceneHost.mount(host, ctx => PS.scenes.chloroplast(ctx, opts)).
   Returns { scene, camera, update, resize, select, setCutaway, setLabels }.
   ===================================================================== */
(function (PS) {
  "use strict";
  PS.scenes = PS.scenes || {};

  PS.scenes.chloroplast = function (ctx, opts) {
    const { THREE, renderer, host, canvas, reducedMotion } = ctx;
    opts = opts || {};
    renderer.localClippingEnabled = true;

    const scene = new THREE.Scene();
    scene.fog = new THREE.Fog(0x08120c, 9, 18);
    const camera = new THREE.PerspectiveCamera(34, 1, 0.05, 60);

    /* ---- Light ------------------------------------------------------ */
    scene.add(new THREE.HemisphereLight(0xeaffe4, 0x0a170e, 0.8));
    const sun = new THREE.DirectionalLight(0xffe0a0, 1.15); sun.position.set(-3, 6, 5); scene.add(sun);
    const rim = new THREE.DirectionalLight(0x52d2da, 0.55); rim.position.set(5, -2, -5); scene.add(rim);
    const fill = new THREE.PointLight(0xc8ffd6, 0.55, 14); fill.position.set(0.5, 1.2, 3); scene.add(fill);

    /* ---- Geometry constants (µm) ------------------------------------- */
    const A = 2.6, B = 1.0, C = 1.65;          // half-axes: length, thickness, width
    const CUT = 0.02;                            // cut-away plane z = CUT (front removed)
    const clip = new THREE.Plane(new THREE.Vector3(0, 0, -1), CUT);
    const clipList = [clip];
    let cutaway = true;

    let seed = 11;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const PART = {}; PS.CHLOROPLAST_PARTS.forEach(p => { PART[p.id] = p; });
    const mats = {};
    const pickables = [];
    const root = new THREE.Group(); scene.add(root);

    function material(part, extra) {
      const m = new THREE.MeshStandardMaterial(Object.assign({
        color: new THREE.Color(PART[part].color), roughness: 0.55, metalness: 0, clippingPlanes: clipList
      }, extra || {}));
      (mats[part] = mats[part] || []).push(m);
      return m;
    }
    function pickable(mesh, part) { mesh.userData.part = part; pickables.push(mesh); return mesh; }
    /* Half-thickness of the lens at (x, z), used to keep things inside */
    const halfY = (x, z) => { const k = 1 - (x * x) / (A * A) - (z * z) / (C * C); return k > 0 ? B * Math.sqrt(k) : 0; };

    /* ---- Envelope: outer + inner membrane, stroma ---------------------- */
    const sphere = new THREE.SphereGeometry(1, 96, 48);
    const outer = new THREE.Mesh(sphere, material("outer", { transparent: true, opacity: 0.38, side: THREE.DoubleSide, depthWrite: false, roughness: 0.35 }));
    outer.scale.set(A, B, C); outer.renderOrder = 3; root.add(pickable(outer, "outer"));
    const inner = new THREE.Mesh(sphere, material("inner", { transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false, roughness: 0.45 }));
    inner.scale.set(A * 0.955, B * 0.92, C * 0.955); inner.renderOrder = 2; root.add(pickable(inner, "inner"));
    const stroma = new THREE.Mesh(sphere, material("stroma", { transparent: true, opacity: 0.2, side: THREE.BackSide, depthWrite: false }));
    stroma.scale.set(A * 0.94, B * 0.9, C * 0.94); stroma.renderOrder = 1; root.add(pickable(stroma, "stroma"));

    /* Cut edges: outlines where the plane slices the two membranes */
    function ring(ax, by, color, opacity) {
      const pts = new THREE.EllipseCurve(0, 0, ax, by, 0, Math.PI * 2).getPoints(160).map(p => new THREE.Vector3(p.x, p.y, CUT));
      const line = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color, transparent: true, opacity }));
      root.add(line); return line;
    }
    const kz = Math.sqrt(1 - (CUT * CUT) / (C * C));
    const ringOuter = ring(A * kz, B * kz, 0xb6f0a0, 0.9);
    const ringInner = ring(A * 0.955 * kz, B * 0.92 * kz, 0x7ccf68, 0.9);
    /* Stroma section face: the gel you see where the model is cut */
    const face = new THREE.Mesh(new THREE.CircleGeometry(1, 96), new THREE.MeshBasicMaterial({ color: 0x3d7d3f, transparent: true, opacity: 0.1, depthWrite: false, side: THREE.DoubleSide }));
    face.scale.set(A * 0.94 * kz, B * 0.9 * kz, 1); face.position.z = CUT - 0.001; root.add(face);

    /* ---- Grana: stacks of thylakoid discs --------------------------- */
    const grana = [];
    for (let tries = 0; grana.length < 34 && tries < 4000; tries++) {
      const x = (rnd() * 2 - 1) * A * 0.8, z = (rnd() * 2 - 1) * C * 0.8;
      const r = 0.2 + rnd() * 0.08;
      const n = 6 + Math.floor(rnd() * 8);                   // thylakoids per granum
      const step = 0.044, h = n * step;
      const hy = halfY(x, z) * 0.82;
      if (hy < h / 2 + 0.05) continue;
      if ((x * x) / ((A * 0.86) ** 2) + (z * z) / ((C * 0.86) ** 2) > 1) continue;
      if (grana.some(g => Math.hypot(g.x - x, g.z - z) < g.r + r + 0.2)) continue;
      const y = (rnd() * 2 - 1) * Math.max(0, hy - h / 2) * 0.5;
      grana.push({ x, y, z, r, n, step, h });
    }
    const discGeo = new THREE.CylinderGeometry(1, 1, 1, 40, 1, false);
    const totalDiscs = grana.reduce((s, g) => s + g.n, 0);
    const discs = new THREE.InstancedMesh(discGeo, material("thylakoid", { side: THREE.DoubleSide, roughness: 0.4, emissive: new THREE.Color(0x0b2a12) }), totalDiscs);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s3 = new THREE.Vector3();
    const discOwner = [];
    let di = 0;
    grana.forEach((g, gi) => {
      for (let k = 0; k < g.n; k++) {
        const yy = g.y - g.h / 2 + (k + 0.5) * g.step;
        const rr = g.r * (0.94 + 0.06 * Math.sin(k * 1.7 + gi));
        m4.compose(v.set(g.x, yy, g.z), q.identity(), s3.set(rr, g.step * 0.72, rr));
        discs.setMatrixAt(di, m4); discOwner[di] = gi; di++;
      }
    });
    discs.instanceMatrix.needsUpdate = true;
    root.add(pickable(discs, "granum"));

    /* ---- Stroma lamellae: membrane bridges between neighbouring grana --- */
    const links = [];
    grana.forEach((g, i) => {
      const near = grana.map((o, j) => ({ j, d: Math.hypot(o.x - g.x, o.z - g.z) })).filter(o => o.j !== i).sort((a, b) => a.d - b.d).slice(0, 2);
      near.forEach(o => { if (o.d < 1.25 && !links.some(l => (l.a === o.j && l.b === i))) links.push({ a: i, b: o.j }); });
    });
    const lamGeo = new THREE.BoxGeometry(1, 1, 1);
    const lamellae = new THREE.InstancedMesh(lamGeo, material("lamella", { side: THREE.DoubleSide, roughness: 0.45 }), links.length * 2);
    let li = 0;
    const up = new THREE.Vector3(0, 1, 0);
    links.forEach(l => {
      const g1 = grana[l.a], g2 = grana[l.b];
      for (let k = 0; k < 2; k++) {
        const y1 = g1.y - g1.h / 2 + g1.h * (0.25 + 0.5 * rnd()), y2 = g2.y - g2.h / 2 + g2.h * (0.25 + 0.5 * rnd());
        const p1 = new THREE.Vector3(g1.x, y1, g1.z), p2 = new THREE.Vector3(g2.x, y2, g2.z);
        const dir = p2.clone().sub(p1), len = dir.length();
        const mid = p1.clone().add(p2).multiplyScalar(0.5);
        const qq = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), dir.clone().normalize());
        m4.compose(mid, qq, s3.set(len, 0.016, 0.13));
        lamellae.setMatrixAt(li++, m4);
      }
    });
    lamellae.count = li;
    lamellae.instanceMatrix.needsUpdate = true;
    root.add(pickable(lamellae, "lamella"));

    /* ---- Starch grains, plastoglobuli ------------------------------- */
    const free = (r) => {           // a point in the stroma away from grana
      for (let t = 0; t < 600; t++) {
        const x = (rnd() * 2 - 1) * A * 0.75, z = (rnd() * 2 - 1) * C * 0.75;
        const hy = halfY(x, z) * 0.7; if (hy < r + 0.05) continue;
        if ((x * x) / ((A * 0.8) ** 2) + (z * z) / ((C * 0.8) ** 2) > 1) continue;
        if (grana.some(g => Math.hypot(g.x - x, g.z - z) < g.r + r + 0.06)) continue;
        return new THREE.Vector3(x, (rnd() * 2 - 1) * (hy - r) * 0.6, z);
      }
      return new THREE.Vector3(0, 0, -0.5);
    };
    const starchMat = material("starch", { roughness: 0.85 });
    const starchGrains = [];
    for (let i = 0; i < 3; i++) {
      const s = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), starchMat);
      const p = free(0.32); s.position.copy(p); s.scale.set(0.36 + rnd() * 0.1, 0.2 + rnd() * 0.05, 0.27 + rnd() * 0.06); s.rotation.y = rnd() * Math.PI;
      root.add(pickable(s, "starch")); starchGrains.push(s);
    }
    const globGeo = new THREE.SphereGeometry(1, 16, 12);
    const globs = new THREE.InstancedMesh(globGeo, material("globule", { roughness: 0.35, emissive: new THREE.Color(0x3a2400) }), 12);
    const globPos = [];
    for (let i = 0; i < 12; i++) {
      // plastoglobuli sit against thylakoid membranes, so place them next to grana
      const g = grana[Math.floor(rnd() * grana.length)];
      const a = rnd() * Math.PI * 2, rr = g.r + 0.06;
      const p = new THREE.Vector3(g.x + Math.cos(a) * rr, g.y + (rnd() - 0.5) * g.h, g.z + Math.sin(a) * rr);
      const sz = 0.045 + rnd() * 0.03;
      m4.compose(p, q.identity(), s3.set(sz, sz, sz)); globs.setMatrixAt(i, m4); globPos.push(p);
    }
    globs.instanceMatrix.needsUpdate = true;
    root.add(pickable(globs, "globule"));

    /* ---- DNA (nucleoid) and ribosomes: drawn enlarged ------------------ */
    const dnaCenter = free(0.35);
    const dnaPts = [];
    for (let i = 0; i < 64; i++) {
      const a = (i / 64) * Math.PI * 2;
      const rr = 0.26 + 0.05 * Math.sin(a * 5) + 0.03 * Math.sin(a * 11);
      dnaPts.push(new THREE.Vector3(dnaCenter.x + Math.cos(a) * rr, dnaCenter.y + 0.06 * Math.sin(a * 7), dnaCenter.z + Math.sin(a) * rr * 0.8));
    }
    const dna = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(dnaPts, true), 200, 0.016, 8, true),
      material("dna", { roughness: 0.3, emissive: new THREE.Color(0x0b3a3d) }));
    root.add(pickable(dna, "dna"));

    const ribo = [];
    for (let i = 0; i < 260; i++) { const p = free(0.03); ribo.push(p.x, p.y, p.z); }
    const riboGeo = new THREE.BufferGeometry(); riboGeo.setAttribute("position", new THREE.Float32BufferAttribute(ribo, 3));
    const riboMat = new THREE.PointsMaterial({ color: new THREE.Color(PART.ribosome.color), size: 0.045, sizeAttenuation: true, clippingPlanes: clipList, transparent: true, opacity: 0.85 });
    const ribosomes = new THREE.Points(riboGeo, riboMat);
    root.add(pickable(ribosomes, "ribosome"));

    /* ---- Labels (HTML, positioned from 3D anchors) --------------------- */
    const g0 = grana.slice().sort((a, b) => (b.z + b.y * 0.3) - (a.z + a.y * 0.3))[0];   // a granum near the front
    const lam0 = links.length ? (() => { const l = links[0]; const a = grana[l.a], b = grana[l.b]; return new THREE.Vector3((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); })() : new THREE.Vector3();
    const anchors = {
      outer: new THREE.Vector3(-A * 0.55, B * 0.86, CUT),
      inner: new THREE.Vector3(A * 0.6, -B * 0.72, CUT),
      ims: new THREE.Vector3(A * 0.97 * kz, 0, CUT),
      stroma: new THREE.Vector3(-A * 0.5, -B * 0.2, -0.2),
      granum: new THREE.Vector3(g0.x, g0.y + g0.h / 2, g0.z),
      thylakoid: new THREE.Vector3(g0.x + g0.r, g0.y, g0.z),
      lumen: new THREE.Vector3(g0.x, g0.y, g0.z),
      lamella: lam0,
      starch: starchGrains[0].position.clone(),
      globule: globPos[0],
      ribosome: new THREE.Vector3(ribo[0], ribo[1], ribo[2]),
      dna: dnaCenter.clone()
    };
    const labelLayer = PS.el("div", { class: "scene-labels", "aria-hidden": "true" });
    host.appendChild(labelLayer);
    const labels = {};
    const ALWAYS = ["outer", "inner", "stroma", "granum", "lamella", "starch", "dna"];
    PS.CHLOROPLAST_PARTS.forEach(p => {
      const n = PS.el("div", { class: "scene-label is-hidden", text: p.name + (p.enlarged ? " (enlarged)" : "") });
      labelLayer.appendChild(n); labels[p.id] = n;
    });
    let showLabels = opts.labels !== false;
    let selected = null;

    /* ---- Highlighting ------------------------------------------------- */
    const HL = {   // which materials light up for each selection
      thylakoid: ["thylakoid", "lamella"], lumen: ["thylakoid"], granum: ["thylakoid"],
      ims: ["outer", "inner"]
    };
    function highlight(id) {
      Object.keys(mats).forEach(pid => mats[pid].forEach(m => { if (m.emissive && m.userData.e0 === undefined) m.userData.e0 = m.emissive.getHex(); }));
      Object.keys(mats).forEach(pid => mats[pid].forEach(m => { if (m.emissive) m.emissive.setHex(m.userData.e0); }));
      riboMat.size = 0.045; riboMat.color.set(PART.ribosome.color);
      if (!id) return;
      const targets = HL[id] || [id];
      targets.forEach(pid => (mats[pid] || []).forEach(m => { if (m.emissive) m.emissive.set(0x6b4a00).lerp(new THREE.Color(PART[id].color), 0.35); }));
      if (id === "ribosome") { riboMat.size = 0.075; riboMat.color.set(0xffe08a); }
    }

    /* ---- Camera orbit (drag, wheel, pinch, keys) ---------------------- */
    let az = -0.45, pol = 1.08, dist = 7.4;
    let tAz = az, tPol = pol, tDist = dist, fitDist = 7.4;
    let lastInput = -10, clock = 0;
    const pointers = new Map();
    let downAt = null, pinch0 = 0, dist0 = 0;
    canvas.style.cursor = "grab";
    canvas.addEventListener("pointerdown", e => {
      canvas.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      downAt = { x: e.clientX, y: e.clientY, moved: 0 };
      if (pointers.size === 2) { const [a, b] = [...pointers.values()]; pinch0 = Math.hypot(a.x - b.x, a.y - b.y); dist0 = tDist; }
      canvas.style.cursor = "grabbing"; lastInput = clock;
    });
    canvas.addEventListener("pointermove", e => {
      const p = pointers.get(e.pointerId);
      if (!p) { hover(e); return; }
      const dx = e.clientX - p.x, dy = e.clientY - p.y;
      p.x = e.clientX; p.y = e.clientY;
      if (downAt) downAt.moved += Math.abs(dx) + Math.abs(dy);
      if (pointers.size === 2) {
        const [a, b] = [...pointers.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (pinch0) tDist = PS.clamp(dist0 * pinch0 / d, fitDist * 0.45, fitDist * 1.6);
      } else {
        tAz -= dx * 0.008; tPol = PS.clamp(tPol - dy * 0.006, 0.3, 2.5);
      }
      lastInput = clock;
    });
    const end = e => {
      const was = pointers.has(e.pointerId);
      pointers.delete(e.pointerId);
      if (pointers.size < 2) pinch0 = 0;
      canvas.style.cursor = "grab";
      if (was && e.type === "pointerup" && downAt && downAt.moved < 7 && pointers.size === 0) pick(e);
      if (!pointers.size) downAt = null;
    };
    canvas.addEventListener("pointerup", end);
    canvas.addEventListener("pointercancel", end);
    canvas.addEventListener("wheel", e => { e.preventDefault(); tDist = PS.clamp(tDist * (1 + e.deltaY * 0.0012), fitDist * 0.45, fitDist * 1.6); lastInput = clock; }, { passive: false });
    canvas.addEventListener("keydown", e => {
      const k = e.key; let used = true;
      if (k === "ArrowLeft") tAz -= 0.2; else if (k === "ArrowRight") tAz += 0.2;
      else if (k === "ArrowUp") tPol = PS.clamp(tPol - 0.15, 0.3, 2.5); else if (k === "ArrowDown") tPol = PS.clamp(tPol + 0.15, 0.3, 2.5);
      else if (k === "+" || k === "=") tDist = Math.max(fitDist * 0.45, tDist * 0.88); else if (k === "-") tDist = Math.min(fitDist * 1.6, tDist * 1.12);
      else used = false;
      if (used) { e.preventDefault(); lastInput = clock; }
    });

    /* ---- Picking ----------------------------------------------------- */
    const ray = new THREE.Raycaster(); ray.params.Points.threshold = 0.05;
    const ndc = new THREE.Vector2();
    const SHELLS = new Set(["outer", "inner", "stroma"]);
    function hitAt(e) {
      const r = canvas.getBoundingClientRect();
      ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(ndc, camera);
      const hits = ray.intersectObjects(pickables, false).filter(h => !cutaway || h.point.z <= CUT + 0.002);
      if (!hits.length) return null;
      const solid = hits.find(h => !SHELLS.has(h.object.userData.part));
      return (solid || hits[0]).object.userData.part;
    }
    let hoverT = 0;
    function hover(e) {
      const now = performance.now(); if (now - hoverT < 60) return; hoverT = now;
      canvas.style.cursor = hitAt(e) ? "pointer" : "grab";
    }
    function pick(e) { const id = hitAt(e); if (id && opts.onPick) opts.onPick(id); }

    /* ---- Public API --------------------------------------------------- */
    function select(id) { selected = id; highlight(id); }
    function setCutaway(on) {
      cutaway = on;
      Object.keys(mats).forEach(pid => mats[pid].forEach(m => { m.clippingPlanes = on ? clipList : null; m.needsUpdate = true; }));
      riboMat.clippingPlanes = on ? clipList : null; riboMat.needsUpdate = true;
      ringOuter.visible = ringInner.visible = face.visible = on;
      outer.material.opacity = on ? 0.38 : 0.62;
    }
    function setLabels(on) { showLabels = on; }

    /* ---- Frame -------------------------------------------------------- */
    const tmp = new THREE.Vector3();
    let W = 1, H = 1;
    function update(dt) {
      clock += dt;
      if (!reducedMotion && clock - lastInput > 4 && !pointers.size) tAz += dt * 0.05 * Math.sin(clock * 0.2 + 1) ; // slow, gentle sway
      const k = Math.min(1, dt * 7);
      az += (tAz - az) * k; pol += (tPol - pol) * k; dist += (tDist - dist) * k;
      camera.position.set(dist * Math.sin(pol) * Math.sin(az), dist * Math.cos(pol), dist * Math.sin(pol) * Math.cos(az));
      camera.lookAt(0, -0.05, 0);
      // labels
      PS.CHLOROPLAST_PARTS.forEach(p => {
        const n = labels[p.id];
        const want = (showLabels && ALWAYS.includes(p.id)) || selected === p.id;
        if (!want) { n.classList.add("is-hidden"); return; }
        tmp.copy(anchors[p.id]).project(camera);
        if (tmp.z > 1 || Math.abs(tmp.x) > 1.05 || Math.abs(tmp.y) > 1.05) { n.classList.add("is-hidden"); return; }
        n.classList.remove("is-hidden");
        n.classList.toggle("is-active", selected === p.id);
        n.style.transform = `translate(${((tmp.x + 1) / 2 * W - 6).toFixed(1)}px, ${((1 - tmp.y) / 2 * H - 11).toFixed(1)}px)`;
      });
    }
    function resize(w, h) {
      W = w; H = h;
      camera.aspect = w / h;
      // keep the whole chloroplast in view on narrow screens
      const vfov = camera.fov * Math.PI / 180, hfov = 2 * Math.atan(Math.tan(vfov / 2) * camera.aspect);
      fitDist = Math.max((A * (camera.aspect < 1 ? 1.06 : 1.25)) / Math.tan(hfov / 2), (B * 2.4) / Math.tan(vfov / 2), 5.5);
      tDist = dist = fitDist;
      camera.updateProjectionMatrix();
    }

    return { scene, camera, update, resize, select, setCutaway, setLabels };
  };
})(window.PS);
