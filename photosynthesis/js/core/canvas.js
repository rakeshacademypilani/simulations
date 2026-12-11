/* =====================================================================
   Shared 2D canvas host for simulations.

   const view = PS.canvasView(canvas, {
     draw(ctx, W, H, dt, t),   // called every frame while animating, or on request
     animate: true             // run continuously (while visible) or only on request
   });
   view.request();             // draw one frame (for still charts)
   view.animate(true|false);   // start/stop continuous animation

   Handles device-pixel-ratio sharpness, resizing, and pauses when the
   canvas is off-screen or the tab is hidden, so idle sections cost nothing.
   ===================================================================== */
(function (PS) {
  "use strict";
  PS.canvasView = function (canvas, opts) {
    const ctx = canvas.getContext("2d");
    let W = 0, H = 0, visible = true, animating = !!opts.animate, running = false, last = 0, t = 0, pending = false;

    function size() {
      const r = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = r.width; H = r.height;
      canvas.width = Math.max(1, Math.round(W * dpr)); canvas.height = Math.max(1, Math.round(H * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    function paint(dt) { if (W > 0 && H > 0) opts.draw(ctx, W, H, dt, t); }
    function frame(now) {
      if (!animating || !visible || document.hidden) { running = false; return; }
      const dt = Math.min(0.05, (now - (last || now)) / 1000); last = now; t += dt;
      paint(dt);
      requestAnimationFrame(frame);
    }
    function run() {
      if (animating && !running && visible && !document.hidden) { running = true; last = 0; requestAnimationFrame(frame); }
    }
    const api = {
      request() {
        if (running || pending) return;
        pending = true;
        requestAnimationFrame(() => { pending = false; paint(0); });
      },
      animate(on) { animating = on; if (on) run(); else api.request(); },
      get width() { return W; }, get height() { return H; }
    };
    if ("ResizeObserver" in window) new ResizeObserver(() => { size(); paint(0); }).observe(canvas);
    else window.addEventListener("resize", () => { size(); paint(0); });
    if ("IntersectionObserver" in window) new IntersectionObserver(es => { visible = es[0].isIntersecting; run(); }).observe(canvas);
    document.addEventListener("visibilitychange", run);
    size(); paint(0); run();
    return api;
  };
})(window.PS);
