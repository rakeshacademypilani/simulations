/* =====================================================================
   Chamber 5 · 5.1 Electron transport chain simulator.

   Pools (fractions): PQ reduced, PC reduced, lumen proton level.
   Fluxes (electrons per unit time):
     vII  = light on PSII × oxidised PQ available         (water → PQ)
     vB6F = reduced PQ × oxidised PC × (slowed by a steep gradient)
     vI   = light on PSI × reduced PC                     (PC → Fd)
     vCyc = with cyclic flow on, a share of PSI electrons returns Fd → PQ
   Stoichiometry (per electron): 1 H⁺ released into the lumen by water
   splitting, 2 H⁺ moved by cytochrome b₆f (Q cycle); 4 e⁻ per O₂, 2 e⁻
   per NADPH; ATP synthase uses 14 H⁺ per 3 ATP. Steady linear flow
   therefore gives 12 H⁺ per O₂ and ≈1.29 ATP per NADPH; cyclic flow
   raises the ratio towards the 1.5 the Calvin cycle needs.
   ===================================================================== */
(function (PS) {
  "use strict";
  const { $ } = PS;
  const H_PER_ATP = 14 / 3;

  PS.module("lightrx-chain", function () {
    const canvas = $("#chainCanvas"), narr = $("#chainNarr");
    const swII = $("#swPSII"), swI = $("#swPSI"), swC = $("#swCyc");
    const tFlow = PS.task($("#flowTask"), 1), tJam = PS.task($("#jamTask"), 1), tCyc = PS.task($("#cycTask"), 1);
    tFlow.set(PS.progress.isDone("c5-flow") ? 1 : 0); tJam.set(PS.progress.isDone("c5-jam") ? 1 : 0); tCyc.set(PS.progress.isDone("c5-cyclic") ? 1 : 0);

    const S = { lII: true, lI: true, cyc: false, PQ: 0.3, PC: 0.4, H: 0.4,
      vII: 0, vB: 0, vI: 0, vC: 0, vATP: 0, O2: 0, NADPH: 0, ATP: 0, rA: 0, rN: 0, since: 0 };
    const dots = [];         // electrons moving along segments
    let W = 0, H = 0;

    function step(dt) {
      const vII = (S.lII ? 1 : 0) * (1 - S.PQ);
      const vB = 1.3 * S.PQ * (1 - S.PC) * (1 - 0.55 * S.H);
      const vI = (S.lI ? 1 : 0) * S.PC * 1.1;
      const vC = S.cyc ? 0.38 * vI : 0;
      const hIn = vII + 2 * vB;
      const vATP = 3.4 * Math.max(0, S.H - 0.12);            // H⁺ through ATP synthase
      S.PQ = PS.clamp(S.PQ + (vII + vC - vB) * dt * 0.55, 0, 1);
      S.PC = PS.clamp(S.PC + (vB - vI) * dt * 1.1, 0, 1);
      S.H = PS.clamp(S.H + (hIn - vATP) * dt * 0.12, 0, 1);
      Object.assign(S, { vII, vB, vI, vC, vATP });
      const k = 10 * dt;                                       // model electrons per unit time
      S.O2 += vII / 4 * k; S.NADPH += (vI - vC) / 2 * k; S.ATP += vATP / H_PER_ATP * k;
      // smoothed production rates for the live ratio
      const a = Math.min(1, dt * 0.8);
      S.rA += (vATP / H_PER_ATP - S.rA) * a; S.rN += ((vI - vC) / 2 - S.rN) * a;
      S.since += dt;
      // electrons on the move, in proportion to each flux
      const L = layout();
      [["II", vII], ["B", vB], ["I", vI], ["C", vC]].forEach(([seg, v]) => { if (Math.random() < v * dt * 7) dots.push({ seg, t: 0 }); });
      for (let i = dots.length - 1; i >= 0; i--) { dots[i].t += dt / 0.9; if (dots[i].t >= 1) dots.splice(i, 1); }
      void L;
      // discoveries
      if (S.lII && S.lI && S.NADPH >= 15 && PS.progress.done("c5-flow")) tFlow.set(1);
      if (S.lII && !S.lI && S.PC > 0.9 && S.PQ > 0.85 && PS.progress.done("c5-jam")) tJam.set(1);
      if (S.cyc && S.lII && S.lI && S.since > 3 && ratio() >= 1.5 && PS.progress.done("c5-cyclic")) tCyc.set(1);
    }
    const ratio = () => S.lI && S.rN > 0.03 ? S.rA / S.rN : 0;

    /* ---- Drawing ---------------------------------------------------- */
    function layout() {
      const y0 = H * 0.42, y1 = H * 0.62, my = (y0 + y1) / 2;
      const X = f => W * f;
      return { y0, y1, my, psii: X(0.12), pq: X(0.26), b6f: X(0.39), pc: X(0.49), psi: X(0.6), fd: X(0.7), fnr: X(0.79), atp: X(0.92) };
    }
    function seg(L, s) {      // segment endpoints for each electron route
      if (s === "II") return [[L.psii, L.my - 6], [L.pq, L.my]];
      if (s === "B") return [[L.pq, L.my], [L.b6f, L.my], [L.pc, L.y1 + 18], [L.psi, L.y1 + 6]];
      if (s === "I") return [[L.psi, L.y0 - 4], [L.fd, L.y0 - 26], [L.fnr, L.y0 - 30]];
      return [[L.fd, L.y0 - 26], [(L.fd + L.pq) / 2, L.y0 - 62], [L.pq, L.y0 - 6]];
    }
    function along(pts, t) {
      const d = []; let tot = 0;
      for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); d.push(l); tot += l; }
      let s = t * tot, i = 0; while (i < d.length - 1 && s > d[i]) { s -= d[i]; i++; }
      const u = d[i] ? s / d[i] : 0; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * u, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * u];
    }
    function txt(ctx, s, x, y, col, size, w, al) { ctx.fillStyle = col; ctx.font = `${w || 700} ${size}px "Segoe UI", system-ui, sans-serif`; ctx.textAlign = al || "center"; ctx.textBaseline = "middle"; ctx.fillText(s, x, y); }
    // fixed scatter positions for protons in the lumen
    const hPos = []; for (let i = 0; i < 70; i++) hPos.push([((i * 73) % 100) / 100, ((i * 37) % 100) / 100]);

    function draw(ctx, time) {
      const L = layout(), fs = Math.max(9, Math.min(12, W / 70));
      ctx.clearRect(0, 0, W, H);
      // compartments
      ctx.fillStyle = "rgba(132,200,102,.05)"; ctx.fillRect(0, 0, W, L.y0);
      ctx.fillStyle = "rgba(240,138,93,.06)"; ctx.fillRect(0, L.y1, W, H - L.y1);
      txt(ctx, "STROMA", W - 12, 16, "#9fd48a", fs - 1, 800, "right");
      txt(ctx, `THYLAKOID LUMEN · pH ${(7.8 - 2.8 * S.H).toFixed(1)}`, 12, H - 14, "#f3a37f", fs - 1, 800, "left");
      // membrane
      const mg = ctx.createLinearGradient(0, L.y0, 0, L.y1);
      mg.addColorStop(0, "#2a5a33"); mg.addColorStop(0.5, "#173b22"); mg.addColorStop(1, "#2a5a33");
      ctx.fillStyle = mg; ctx.fillRect(0, L.y0, W, L.y1 - L.y0);
      // protons in the lumen
      ctx.fillStyle = "#f5a06b";
      const nH = Math.round(S.H * hPos.length);
      for (let i = 0; i < nH; i++) txt(ctx, "H⁺", 8 + hPos[i][0] * (W - 16), L.y1 + 22 + hPos[i][1] * (H - L.y1 - 44), "rgba(245,160,107,.75)", fs - 2, 700);
      // complexes
      const box = (x, y, w, h, col, label, sub) => {
        ctx.fillStyle = col; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x - w / 2, y - h / 2, w, h, 10) : ctx.rect(x - w / 2, y - h / 2, w, h); ctx.fill();
        ctx.strokeStyle = "rgba(255,255,255,.25)"; ctx.lineWidth = 1; ctx.stroke();
        txt(ctx, label, x, y - (sub ? 6 : 0), "#fff", fs, 800); if (sub) txt(ctx, sub, x, y + 8, "rgba(255,255,255,.7)", fs - 2, 600);
      };
      const cw = Math.max(42, W * 0.075), chh = (L.y1 - L.y0) + 30;
      box(L.psii, L.my, cw, chh, `rgba(63,139,56,${0.75 + 0.25 * S.vII})`, "PSII", "P680");
      box(L.b6f, L.my, cw * 0.85, chh * 0.9, "#55606a", "b₆f", "");
      box(L.psi, L.my, cw, chh, `rgba(63,139,56,${0.75 + 0.25 * S.vI})`, "PSI", "P700");
      box(L.fnr, L.y0 - 30, cw * 0.8, 26, "#3a6d7a", "FNR", "");
      // PQ pool in the membrane (filled = reduced)
      for (let i = 0; i < 5; i++) { const x = L.pq - 26 + i * 13, y = L.my + (i % 2 ? 5 : -5); ctx.beginPath(); ctx.arc(x, y, 5, 0, Math.PI * 2); ctx.fillStyle = i / 5 < S.PQ ? "#f5c04e" : "rgba(245,192,78,.2)"; ctx.fill(); }
      txt(ctx, "PQ", L.pq, L.y0 - 10, "#f5c04e", fs - 1, 800);
      // PC on the lumen side, Fd on the stroma side
      ctx.beginPath(); ctx.arc(L.pc, L.y1 + 18, 9, 0, Math.PI * 2); ctx.fillStyle = S.PC > 0.5 ? "#52d2da" : "rgba(82,210,218,.3)"; ctx.fill();
      txt(ctx, "PC", L.pc, L.y1 + 36, "#93ecf0", fs - 1, 800);
      ctx.beginPath(); ctx.arc(L.fd, L.y0 - 26, 9, 0, Math.PI * 2); ctx.fillStyle = "#c9a45a"; ctx.fill();
      txt(ctx, "Fd", L.fd, L.y0 - 44, "#e2c98a", fs - 1, 800);
      // ATP synthase: membrane stalk + head in the stroma, spinning with proton flow
      ctx.fillStyle = "#6b5a8e"; ctx.fillRect(L.atp - 10, L.y0, 20, L.y1 - L.y0);
      ctx.beginPath(); ctx.arc(L.atp, L.y0 - 26, 20, 0, Math.PI * 2); ctx.fillStyle = "#8a74b6"; ctx.fill();
      const rot = time * 5 * S.vATP;
      for (let i = 0; i < 3; i++) { const a = rot + i * 2.094; ctx.beginPath(); ctx.arc(L.atp + Math.cos(a) * 11, L.y0 - 26 + Math.sin(a) * 11, 5, 0, Math.PI * 2); ctx.fillStyle = "#d9cdf2"; ctx.fill(); }
      txt(ctx, "ATP synthase", W - 8, L.y0 - 58, "#cdbdf0", fs - 1, 800, "right");
      const wide = W >= 520;
      if (S.vATP > 0.05) { txt(ctx, "H⁺ ↑", L.atp + 26, L.my, "#f5a06b", fs, 800, "left"); if (wide) txt(ctx, "ADP + Pᵢ → ATP", W - 8, L.y0 - 76, "#f5c04e", fs - 1, 700, "right"); }
      // photons
      const photon = (x, on, nm) => {
        if (!on) return;
        ctx.strokeStyle = nm === 680 ? "#ff5a4a" : "#b3263b"; ctx.lineWidth = 2;
        ctx.beginPath(); for (let i = 0; i <= 30; i++) { const top = Math.min(50, L.y0 * 0.3), yy = top + i * (L.y0 - 46 - top) / 30; ctx.lineTo(x - 30 + i * 0.8 + Math.sin(i * 0.9 - time * 12) * 4, yy); } ctx.stroke();
        txt(ctx, nm + " nm", x + 2, Math.min(62, L.y0 * 0.3 + 12), ctx.strokeStyle, fs - 2, 700, "left");
      };
      photon(L.psii, S.lII, 680); photon(L.psi, S.lI, 700);
      // water splitting and NADPH
      if (wide && S.vII > 0.05) txt(ctx, "2H₂O → O₂ + 4H⁺", L.psii, L.y1 + 40, "#8fb7ff", fs - 1, 700);
      if (wide && S.vI - S.vC > 0.05) txt(ctx, "NADP⁺ + 2e⁻ + H⁺ → NADPH", L.fnr - 24, L.y0 - 62, "#93ecf0", fs - 1, 700);
      // electron routes and moving electrons
      ctx.setLineDash([3, 5]); ctx.lineWidth = 1.2; ctx.strokeStyle = "rgba(255,230,140,.25)";
      ["II", "B", "I"].concat(S.cyc ? ["C"] : []).forEach(s => { const p = seg(L, s); ctx.beginPath(); p.forEach((q, i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); ctx.stroke(); });
      ctx.setLineDash([]);
      dots.forEach(d => { const [x, y] = along(seg(L, d.seg), d.t); ctx.beginPath(); ctx.arc(x, y, 4, 0, Math.PI * 2); ctx.fillStyle = "#ffe68c"; ctx.shadowColor = "#ffd34d"; ctx.shadowBlur = 8; ctx.fill(); ctx.shadowBlur = 0; });
      txt(ctx, "e⁻", 12, L.my, "#ffe68c", fs, 800, "left");
    }

    /* ---- Readouts ---------------------------------------------------- */
    const g = id => $("#" + id), pct = v => Math.round(v * 100) + "%";
    let lastN = "";
    function readouts() {
      g("gPQ").style.width = pct(S.PQ); g("vPQ").textContent = pct(S.PQ);
      g("gPC").style.width = pct(S.PC); g("vPC").textContent = pct(S.PC);
      const pH = 7.8 - 2.8 * S.H; g("gpH").style.width = pct(PS.clamp((7.8 - pH) / 3, 0, 1)); g("vpH").textContent = pH.toFixed(1);
      g("kO2").textContent = Math.floor(S.O2); g("kNADPH").textContent = Math.floor(S.NADPH); g("kATP").textContent = Math.floor(S.ATP);
      const r = ratio(); g("kRatio").textContent = r ? r.toFixed(2) : "–";
      narrate(r);
    }
    function narrate(r) {
      let n;
      const m = PS.depth() === "master";
      if (S.lII && S.lI) n = S.cyc
        ? `<b>Linear + cyclic flow.</b> Some electrons from ferredoxin return to plastoquinone and are pumped round again. That adds protons, and so ATP, without making NADPH or O₂. Watch ATP : NADPH climb past 1.5, enough for the Calvin cycle's 3 ATP per 2 NADPH.`
        : PS.pick({
          explore: "<b>Both photosystems lit.</b> Water is split (that is where the oxygen comes from), electrons flow along the membrane to make NADPH, and protons pile up inside and then rush out through ATP synthase, making ATP.",
          understand: "<b>Linear electron flow.</b> PSII takes electrons from water (releasing O₂), passes them via plastoquinone, cytochrome b₆f and plastocyanin to PSI, which boosts them again to reduce NADP⁺. Protons build up in the lumen and flow out through ATP synthase.",
          master: `<b>Linear electron flow.</b> Steady state: 12 H⁺ per O₂ and ATP : NADPH ≈ 1.29 (14 H⁺ per 3 ATP). The Calvin cycle needs 1.5, so linear flow alone falls short: turn on cyclic flow.`
        });
      else if (S.lII && !S.lI) n = S.PC > 0.85
        ? "<b>Jammed.</b> PSI is in the dark, so nothing takes electrons from plastocyanin. The carriers between the photosystems are full (reduced), PSII has nowhere to send its electrons, and water splitting stops. One photosystem alone cannot run the chain."
        : "<b>Only PSII lit.</b> Electrons keep arriving from water, but PSI cannot pass them on. Watch the plastoquinone and plastocyanin fill up…";
      else if (!S.lII && S.lI) n = S.cyc
        ? "<b>Only PSI lit, with cyclic flow.</b> Electrons circle from PSI to ferredoxin and back to plastoquinone, pumping protons. This makes ATP but no NADPH and no O₂; and electrons that leak to NADP⁺ cannot be replaced from water."
        : "<b>Only PSI lit.</b> PSI empties plastocyanin, but nothing refills the chain from water, so the flow dies away. No O₂ is released." + (m ? " This is why far-red light (absorbed by PSI) works poorly alone: Emerson's red drop." : "");
      else n = "<b>Dark.</b> No photoreactions: no electron flow. The proton gradient runs down through ATP synthase and then ATP synthesis stops.";
      if (n !== lastN) { narr.innerHTML = n; lastN = n; }
    }

    PS.canvasView(canvas, { animate: true, draw(ctx, w, h, dt, t) { W = w; H = h; if (dt) step(dt); draw(ctx, t); readouts(); } });
    [[swII, "lII"], [swI, "lI"], [swC, "cyc"]].forEach(([b, k]) => b.addEventListener("click", () => {
      S[k] = !S[k]; b.setAttribute("aria-checked", String(S[k])); S.since = 0; lastN = "";
    }));
    PS.on("depth", () => { lastN = ""; });
  });
})(window.PS);
