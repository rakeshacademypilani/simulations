/* =====================================================================
   SceneHost: how every 3D experience plugs into the page.

   PS.SceneHost.mount(hostElement, sceneFactory, options)

   - three.js (vendor/three.min.js, offline) is loaded only when a 3D
     section comes near the screen, so the landing page stays fast.
   - Shows a loading state, then the scene; shows a clear message and keeps
     the rest of the page working if WebGL is not available.
   - Renders only while the scene is on screen and the tab is visible.
   - Caps pixel ratio and lowers it automatically on slow computers.
   - Respects "reduce motion".

   A scene factory receives { THREE, renderer, host, reducedMotion }
   and returns { update(dt, t), resize(w, h), camera, scene, dispose? }.
   ===================================================================== */
(function (PS) {
  "use strict";
  const { el } = PS;

  let threePromise = null;
  function loadThree(onProgress) {
    if (window.THREE) return Promise.resolve(window.THREE);
    if (threePromise) return threePromise;
    threePromise = new Promise((resolve, reject) => {
      onProgress && onProgress(0.25);
      const s = document.createElement("script");
      s.src = "vendor/three.min.js";
      s.async = true;
      s.onload = () => (window.THREE ? resolve(window.THREE) : reject(new Error("three.js did not start")));
      s.onerror = () => reject(new Error("Could not load vendor/three.min.js"));
      document.head.appendChild(s);
    });
    return threePromise;
  }

  function webglAvailable() {
    try {
      const c = document.createElement("canvas");
      return !!(window.WebGLRenderingContext && (c.getContext("webgl2") || c.getContext("webgl")));
    } catch (e) { return false; }
  }

  PS.SceneHost = {
    loadThree,
    webglAvailable,
    mount(host, factory, opts) {
      opts = opts || {};
      const state = el("div", { class: "scene-state", role: "status" }, [
        el("div", { class: "spinner", "aria-hidden": "true" }),
        el("div", { text: opts.loadingText || "Preparing the 3D model…" }),
        el("div", { class: "loadbar", "aria-hidden": "true" }, [el("i")])
      ]);
      host.appendChild(state);
      const loadbar = state.querySelector(".loadbar i");
      const setLoad = p => { loadbar.style.width = Math.round(p * 100) + "%"; };

      const api = { ready: false, instance: null, onReady: [], whenReady(fn) { this.ready ? fn(this.instance) : this.onReady.push(fn); } };

      function fail(msg) {
        state.classList.add("is-error");
        state.innerHTML = "";
        state.append(el("b", { text: "The 3D view could not start on this computer." }),
          el("div", { text: msg || "WebGL may be switched off in this browser. Everything else on the page still works." }));
      }

      function start() {
        if (!webglAvailable()) { fail(); return; }
        setLoad(0.1);
        loadThree(setLoad).then(THREE => {
          setLoad(0.6);
          let renderer;
          try {
            renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
          } catch (e) { fail(); return; }
          const maxDpr = Math.min(window.devicePixelRatio || 1, opts.maxDpr || 1.75);
          let dpr = maxDpr;
          renderer.setPixelRatio(dpr);
          renderer.outputEncoding = THREE.sRGBEncoding;
          renderer.setClearColor(0x000000, 0);
          const canvas = renderer.domElement;
          canvas.setAttribute("tabindex", "0");
          if (opts.label) canvas.setAttribute("aria-label", opts.label);
          host.insertBefore(canvas, host.firstChild);

          const inst = factory({ THREE, renderer, host, canvas, reducedMotion: PS.reducedMotion });
          api.instance = inst;

          /* Size */
          function size() {
            const w = Math.max(1, host.clientWidth), h = Math.max(1, host.clientHeight);
            renderer.setSize(w, h, false);
            inst.resize && inst.resize(w, h);
            draw(0);
          }
          const ro = "ResizeObserver" in window ? new ResizeObserver(size) : null;
          ro ? ro.observe(host) : window.addEventListener("resize", size);

          /* Visibility: render only while on screen */
          let visible = true, running = false, last = 0, t = 0;
          let slowFrames = 0;
          function draw(dt) {
            t += dt;
            inst.update && inst.update(dt, t);
            renderer.render(inst.scene, inst.camera);
          }
          function loop(now) {
            if (!visible || document.hidden) { running = false; return; }
            const dt = Math.min(0.05, (now - (last || now)) / 1000); last = now;
            // Adaptive quality: if frames stay slow, lower the resolution once.
            if (dt > 0.034) { if (++slowFrames > 90 && dpr > 1) { dpr = 1; renderer.setPixelRatio(dpr); size(); } } else slowFrames = Math.max(0, slowFrames - 1);
            draw(dt);
            requestAnimationFrame(loop);
          }
          function run() { if (!running && visible && !document.hidden) { running = true; last = 0; requestAnimationFrame(loop); } }
          if ("IntersectionObserver" in window) {
            new IntersectionObserver(es => { visible = es[0].isIntersecting; run(); }, { threshold: 0.01 }).observe(host);
          }
          document.addEventListener("visibilitychange", run);
          api.kick = run;        // scenes call this after a change so a paused scene redraws

          size();
          setLoad(1);
          setTimeout(() => { state.hidden = true; }, 180);
          api.ready = true;
          api.onReady.forEach(fn => fn(inst));
          run();
        }).catch(err => { console.error(err); fail("The 3D engine file (vendor/three.min.js) could not be loaded."); });
      }

      /* Lazy start: only when the host comes near the viewport */
      if ("IntersectionObserver" in window && !opts.eager) {
        const io = new IntersectionObserver(es => {
          if (es.some(e => e.isIntersecting)) { io.disconnect(); start(); }
        }, { rootMargin: "400px 0px" });
        io.observe(host);
      } else start();

      return api;
    }
  };
})(window.PS);
