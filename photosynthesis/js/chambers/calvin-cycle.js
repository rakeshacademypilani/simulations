/* =====================================================================
   Chamber 6 · 6.1 The Calvin cycle, carbon by carbon.

   Pools are whole molecules; the learner runs each phase:
     Fixation      RuBP (5C) + CO₂ → 2 × 3-PGA (3C)            [RuBisCO]
     Reduction     3-PGA + ATP + NADPH → G3P (3C)
     Export        G3P leaves (to sucrose, starch …)
     Regeneration  5 G3P (15C) + 3 ATP → 3 RuBP (15C)
   Carbon is conserved at every step:
     5·RuBP + 3·PGA + 3·G3P + 3·exported = 15 + CO₂ fixed
   (starting from 3 RuBP). One G3P exported per 3 CO₂ keeps RuBP
   constant and costs 9 ATP + 6 NADPH.
   ===================================================================== */
(function (PS) {
  "use strict";
  const { $, el } = PS;

  PS.module("calvin-cycle", function () {
    const canvas = $("#calvinCanvas"), narr = $("#calvinNarr"), audit = $("#carbonAudit"), btnBox = $("#calvinBtns");
    const tTurn = PS.task($("#turnTask"), 1), tHex = PS.task($("#hexTask"), 1), tOver = PS.task($("#overTask"), 1);
    tTurn.set(PS.progress.isDone("c6-turn") ? 1 : 0); tHex.set(PS.progress.isDone("c6-hexose") ? 1 : 0); tOver.set(PS.progress.isDone("c6-overexport") ? 1 : 0);

    const S = { RuBP: 3, PGA: 0, G3P: 0, out: 0, co2: 0, atp: 0, nadph: 0, last: "start" };
    const fly = [];
    let W = 0, H = 0;

    /* ---- Steps ------------------------------------------------------ */
    const mk = (label, sub, fn, cls) => el("button", { class: "btn calvin-btn " + (cls || ""), onclick: fn, html: `<b>${label}</b><small>${sub}</small>` });
    const bFix = mk("1 · Fix CO₂", "RuBisCO adds CO₂ to every RuBP", () => act("fix"));
    const bRed = mk("2 · Reduce", "ATP + NADPH turn 3-PGA into G3P", () => act("reduce"));
    const bExp = mk("3 · Export 1 G3P", "Send one G3P out of the cycle", () => act("export"));
    const bReg = mk("4 · Regenerate", "5 G3P + 3 ATP → 3 RuBP", () => act("regen"));
    const bReset = el("button", { class: "btn btn--sm", text: "Start again with 3 RuBP", onclick: () => { Object.assign(S, { RuBP: 3, PGA: 0, G3P: 0, out: 0, co2: 0, atp: 0, nadph: 0, last: "start" }); fly.length = 0; update(); } });
    btnBox.append(bFix, bRed, bExp, bReg, bReset);

    function act(k) {
      if (k === "fix" && S.RuBP > 0) {
        const n = S.RuBP; S.RuBP = 0; S.PGA += 2 * n; S.co2 += n;
        launch("RuBP", "PGA", 3, Math.min(n * 2, 6)); for (let i = 0; i < Math.min(n, 6); i++) fly.push({ tok: "CO₂", from: "air", to: "fix", t: -i * 0.08 });
      } else if (k === "reduce" && S.PGA > 0) {
        const n = S.PGA; S.G3P += n; S.atp += n; S.nadph += n; S.PGA = 0;
        launch("PGA", "G3P", 3, Math.min(n, 6)); fly.push({ tok: "ATP", from: "air", to: "red", t: 0 }, { tok: "NADPH", from: "air", to: "red", t: -0.15 });
      } else if (k === "export" && S.G3P > 0) {
        S.G3P -= 1; S.out += 1; launch("G3P", "OUT", 3, 1);
      } else if (k === "regen" && S.G3P >= 5) {
        const g = Math.floor(S.G3P / 5); S.G3P -= 5 * g; S.RuBP += 3 * g; S.atp += 3 * g;
        launch("G3P", "RuBP", 5, Math.min(3 * g, 6)); fly.push({ tok: "ATP", from: "air", to: "reg", t: 0 });
      } else return;
      S.last = k; update();
    }
    function launch(from, to, nC, n) { for (let i = 0; i < n; i++) fly.push({ mol: nC, from, to, t: -i * 0.07 }); }

    const stalled = () => S.RuBP === 0 && S.PGA === 0 && S.G3P < 5;
    function update() {
      bFix.disabled = S.RuBP === 0; bRed.disabled = S.PGA === 0; bExp.disabled = S.G3P === 0; bReg.disabled = S.G3P < 5;
      $("#kCO2").textContent = S.co2; $("#kATP6").textContent = S.atp; $("#kNADPH6").textContent = S.nadph; $("#kG3P").textContent = S.out;
      const inside = 5 * S.RuBP + 3 * S.PGA + 3 * S.G3P, outC = 3 * S.out;
      audit.innerHTML = `<span class="overline">Carbon audit</span><div class="audit-row">` +
        `<span>In the cycle <b>${inside}</b></span><span>+ exported <b>${outC}</b></span><span>= <b>${inside + outC}</b></span></div>` +
        `<div class="audit-row audit-row--sub"><span>Started with 15 (3 RuBP) + CO₂ fixed ${S.co2} = <b>${15 + S.co2}</b> ✓</span></div>`;
      const balanced = S.PGA === 0 && S.G3P === 0 && S.RuBP >= 3;
      if (balanced && S.out >= 1 && S.co2 >= 3 && PS.progress.done("c6-turn")) tTurn.set(1);
      if (balanced && S.out >= 2 && PS.progress.done("c6-hexose")) tHex.set(1);
      if (stalled() && S.out > 0 && PS.progress.done("c6-overexport")) tOver.set(1);
      narrate();
    }

    function narrate() {
      const m = PS.depth() === "master", ex = PS.depth() === "explore";
      let n;
      if (stalled() && S.co2 > 0) n = `<b>The cycle has stalled.</b> No RuBP is left to catch CO₂, and there are fewer than 5 G3P to rebuild it. ${S.G3P ? `The ${S.G3P} remaining G3P ` + (S.G3P === 1 ? "is" : "are") + " stuck." : ""} Too much sugar left the cycle: of every 6 G3P made, 5 must stay to regenerate 3 RuBP. Press "Start again".`;
      else switch (S.last) {
        case "start": n = ex ? "<b>Three RuBP molecules</b> (5 carbons each) are waiting to catch carbon dioxide. Press step 1." : "<b>Start: 3 RuBP</b>, 15 carbon atoms. Each turn of the cycle fixes 3 CO₂. Press step 1 to let RuBisCO fix CO₂."; break;
        case "fix": n = ex ? `<b>CO₂ caught!</b> Each RuBP took in one CO₂ and split into two 3-carbon molecules. Now give them energy: press step 2.`
          : `<b>Fixation.</b> RuBisCO joined each CO₂ to a RuBP (5C + 1C = 6C), which at once split into two 3-PGA (3C). Count the beads: no carbon was lost. 3-PGA is the first stable product, which is why this is called the C₃ pathway.` + (m ? " RuBisCO is slow (about 3 reactions per second per site), so leaves make huge amounts of it: it is probably the most abundant protein on Earth." : ""); break;
        case "reduce": n = ex ? "<b>Energy added.</b> ATP and NADPH from the light reactions turned each 3-PGA into G3P, a 3-carbon sugar." : `<b>Reduction.</b> Each 3-PGA was phosphorylated by ATP and reduced by NADPH to G3P, a three-carbon sugar phosphate. This is where most of the light reactions' energy ends up. ${S.G3P >= 6 ? "Now export one G3P (step 3), or regenerate RuBP (step 4)." : ""}`; break;
        case "export": n = S.G3P === 0 && S.PGA === 0 && S.RuBP >= 3
          ? `<b>One G3P exported, and the cycle is back where it started</b> with ${S.RuBP} RuBP. Balance so far: ${S.co2} CO₂, ${S.atp} ATP and ${S.nadph} NADPH for ${S.out} exported G3P${S.out >= 2 ? `, enough for ${Math.floor(S.out / 2)} glucose` : ""}.`
          : S.G3P >= 5 ? `<b>One G3P exported.</b> ${S.G3P} G3P are left in the cycle: enough to regenerate RuBP (step 4).` : `<b>Exported.</b> Careful: only ${S.G3P} G3P left in the cycle; regeneration needs 5.`; break;
        case "regen": n = (ex ? "<b>RuBP rebuilt.</b> Five 3-carbon sugars were rearranged into three 5-carbon RuBP (15 carbons either way), ready to catch more CO₂." : "<b>Regeneration.</b> A series of rearrangements turned 5 G3P (15 C) into 3 ribulose-5-phosphate (15 C), and ATP phosphorylated each to RuBP.")
          + (S.RuBP > 3 ? (m ? " Keeping all the G3P made RuBP increase: the cycle is autocatalytic, which is how a leaf builds up its RuBP pool at dawn." : " By keeping all the sugar, you built up more RuBP than you started with.") : "")
          + (S.out && S.PGA === 0 && S.G3P === 0 && S.RuBP >= 3 ? ` Balance so far: ${S.co2} CO₂, ${S.atp} ATP and ${S.nadph} NADPH for ${S.out} exported G3P${S.out >= 2 ? `, enough for ${Math.floor(S.out / 2)} glucose` : ""}.` : ""); break;
      }
      if (n !== narr.innerHTML) narr.innerHTML = n;
    }

    /* ---- Drawing ------------------------------------------------------ */
    const ANG = { RuBP: -Math.PI / 2, PGA: Math.PI / 6, G3P: Math.PI * 5 / 6 };
    function geo() {
      const R = Math.min(W * 0.32, H * 0.33), cx = W * 0.5, cy = H * 0.5;
      const at = (a, r) => [cx + Math.cos(a) * (r || R), cy + Math.sin(a) * (r || R)];
      return { R, cx, cy, at, OUT: [W * 0.12, H * 0.9] };
    }
    const r0 = () => Math.max(3, Math.min(5, W / 120));
    function mol(ctx, x, y, nC, a) {
      const r = r0(), d = r * 2.3, w = (nC - 1) * d, x0 = x - w / 2;
      ctx.globalAlpha = a == null ? 1 : a;
      ctx.strokeStyle = "rgba(220,230,220,.55)"; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x0 + w, y); ctx.stroke();
      const ph = nC === 5 ? [0, 4] : [2];             // phosphate positions: RuBP C1 & C5; 3-PGA & G3P C3
      for (let i = 0; i < nC; i++) {
        const bx = x0 + i * d;
        if (ph.includes(i)) { ctx.beginPath(); ctx.moveTo(bx, y); ctx.lineTo(bx, y - r * 2); ctx.stroke(); ctx.beginPath(); ctx.arc(bx, y - r * 2.3, r * 0.7, 0, Math.PI * 2); ctx.fillStyle = "#a98be0"; ctx.fill(); }
        ctx.beginPath(); ctx.arc(bx, y, r, 0, Math.PI * 2); ctx.fillStyle = "#3d4a42"; ctx.fill(); ctx.strokeStyle = "#cfe3c8"; ctx.lineWidth = 1; ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
    function txt(ctx, s, x, y, col, size, w, al) { ctx.fillStyle = col; ctx.font = `${w || 700} ${size}px "Segoe UI", system-ui, sans-serif`; ctx.textAlign = al || "center"; ctx.textBaseline = "middle"; ctx.fillText(s, x, y); }
    function pool(ctx, x, y, count, nC, label, col, fs) {
      const r = r0(), cols = nC === 5 ? 2 : 3, max = 12, mw = (nC - 1) * r * 2.3 + r * 4, rh = r * 5;
      const shown = Math.min(count, max), rows = Math.ceil(shown / cols) || 1;
      const gw = Math.min(shown || 1, cols) * mw;
      for (let i = 0; i < shown; i++) mol(ctx, x - gw / 2 + mw / 2 + (i % cols) * mw, y - (rows - 1) * rh / 2 + Math.floor(i / cols) * rh + r, nC);
      txt(ctx, `${label} × ${count}`, x, y - rows * rh / 2 - r * 3, col, fs, 800);
      if (count > max) txt(ctx, `+${count - max} more`, x, y + rows * rh / 2 + r * 2, "rgba(255,255,255,.6)", fs - 2, 600);
    }

    function draw(ctx, dt, time) {
      const g = geo(), fs = Math.max(10, Math.min(13, W / 50));
      ctx.clearRect(0, 0, W, H);
      txt(ctx, "STROMA", W - 12, 16, "#9fd48a", fs - 1, 800, "right");
      // cycle ring with arrows
      ctx.lineWidth = 10; ctx.strokeStyle = "rgba(132,200,102,.14)"; ctx.beginPath(); ctx.arc(g.cx, g.cy, g.R, 0, Math.PI * 2); ctx.stroke();
      const arc = (a1, a2, col) => {
        ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(g.cx, g.cy, g.R, a1 + 0.42, a2 - 0.42); ctx.stroke();
        const [hx, hy] = g.at(a2 - 0.42), ta = a2 - 0.42 + Math.PI / 2;
        ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(hx + Math.cos(ta) * 8, hy + Math.sin(ta) * 8);
        ctx.lineTo(hx + Math.cos(ta + 2.4) * 8, hy + Math.sin(ta + 2.4) * 8); ctx.lineTo(hx + Math.cos(ta - 2.4) * 8, hy + Math.sin(ta - 2.4) * 8); ctx.fill();
      };
      arc(ANG.RuBP, ANG.PGA, "#f5c04e"); arc(ANG.PGA, ANG.G3P, "#52d2da"); arc(ANG.G3P, ANG.RuBP + Math.PI * 2, "#9fd48a");
      // phase labels outside the ring
      const lab = (a, t1, t2, col) => { const [x, y] = g.at(a, g.R + 34); txt(ctx, t1, x, y - 7, col, fs, 800); txt(ctx, t2, x, y + 9, "rgba(255,255,255,.6)", fs - 2, 600); };
      lab((ANG.RuBP + ANG.PGA) / 2, "1 Fixation", "+ CO₂ · RuBisCO", "#f5c04e");
      lab((ANG.PGA + ANG.G3P) / 2, "2 Reduction", "+ ATP, NADPH", "#52d2da");
      lab((ANG.G3P + ANG.RuBP + Math.PI * 2) / 2, "4 Regeneration", "+ ATP", "#9fd48a");
      // pools
      pool(ctx, ...g.at(ANG.RuBP), S.RuBP, 5, "RuBP", "#e2c98a", fs);
      pool(ctx, ...g.at(ANG.PGA), S.PGA, 3, "3-PGA", "#f5c04e", fs);
      pool(ctx, ...g.at(ANG.G3P), S.G3P, 3, "G3P", "#93ecf0", fs);
      // export
      const [gx, gy] = g.at(ANG.G3P), [ox, oy] = g.OUT;
      ctx.setLineDash([4, 5]); ctx.strokeStyle = "rgba(147,236,240,.5)"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(gx - 10, gy + 30); ctx.lineTo(ox + 30, oy - 14); ctx.stroke(); ctx.setLineDash([]);
      txt(ctx, `3 Exported G3P: ${S.out}`, ox, oy, "#93ecf0", fs, 800, "left");
      txt(ctx, S.out >= 2 ? `= ${S.out * 3} C, ${Math.floor(S.out / 2)} hexose` : "to sucrose, starch …", ox, oy + 16, "rgba(255,255,255,.55)", fs - 2, 600, "left");
      // flying molecules and tokens
      for (let i = fly.length - 1; i >= 0; i--) {
        const f = fly[i]; f.t += dt / 1.1; if (f.t >= 1) { fly.splice(i, 1); continue; } if (f.t < 0) continue;
        const e = f.t < 0.5 ? 2 * f.t * f.t : 1 - Math.pow(-2 * f.t + 2, 2) / 2;
        if (f.mol) {
          let x, y;
          if (f.to === "OUT") { x = gx + (ox + 40 - gx) * e; y = gy + (oy - gy) * e; }
          else { let a1 = ANG[f.from], a2 = ANG[f.to]; if (a2 < a1) a2 += Math.PI * 2; [x, y] = g.at(a1 + (a2 - a1) * e, g.R - 22); }
          mol(ctx, x, y, f.to === "RuBP" ? 5 : 3, 1 - Math.max(0, f.t - 0.8) * 5);
        } else {
          const aMid = f.to === "fix" ? (ANG.RuBP + ANG.PGA) / 2 : f.to === "red" ? (ANG.PGA + ANG.G3P) / 2 : (ANG.G3P + ANG.RuBP + Math.PI * 2) / 2;
          const [sx, sy] = g.at(aMid, g.R + 80), [tx, ty] = g.at(aMid, g.R);
          txt(ctx, f.tok, sx + (tx - sx) * e, sy + (ty - sy) * e, f.tok === "CO₂" ? "#e8e8e8" : f.tok === "ATP" ? "#f5c04e" : "#93ecf0", fs, 800);
        }
      }
      if (stalled() && S.co2 > 0) txt(ctx, "STALLED: no RuBP", g.cx, g.cy, "#f08a5d", fs + 2, 800);
      else txt(ctx, "Calvin cycle", g.cx, g.cy, "rgba(255,255,255,.35)", fs + 1, 800);
      void time;
    }

    PS.canvasView(canvas, { animate: true, draw(ctx, w, h, dt, t) { W = w; H = h; draw(ctx, dt || 0, t); } });
    PS.on("depth", narrate);
    update();
  });
})(window.PS);
