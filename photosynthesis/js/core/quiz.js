/* =====================================================================
   Shared checkpoint quiz.
   PS.quiz({ root, task, checkId, storeKey, questions: [{ q, o: [...], a, why }] })
   - options are shuffled per visit, so the right answer is not always first
   - every answer, right or wrong, shows an explanation and can be retried
   - the checkpoint is earned once every question has been answered
   - optional cfg.onScore(firsts): firsts maps question index → whether
     the FIRST answer given was right (kept across visits)
   ===================================================================== */
(function (PS) {
  "use strict";
  const { el } = PS;

  PS.quiz = function (cfg) {
    const Q = cfg.questions;
    const task = PS.task(cfg.task, Q.length);
    const answered = new Set(PS.store.get(cfg.storeKey, []));
    const firsts = PS.store.get(cfg.storeKey + "First", {});
    task.set(answered.size);
    Q.forEach((item, qi) => {
      const order = item.o.map((_, i) => i).sort(() => Math.random() - 0.5);
      const box = el("div", { class: "q" });
      const why = el("div", { class: "q-why", "aria-live": "polite" });
      const opts = el("div", { class: "q-opts", role: "group", "aria-label": "Answers" });
      order.forEach(i => {
        const b = el("button", { html: item.o[i] });
        b.addEventListener("click", () => {
          const right = i === item.a;
          [...opts.children].forEach(x => { x.disabled = true; });
          b.classList.add(right ? "is-right" : "is-wrong");
          if (!right) opts.children[order.indexOf(item.a)].classList.add("is-right");
          why.innerHTML = "";
          why.append(el("p", { html: (right ? "<strong>Correct.</strong> " : "<strong>Not quite.</strong> ") + item.why }),
            el("button", { class: "btn btn--sm", text: "Try again", onclick: () => { [...opts.children].forEach(x => { x.disabled = false; x.classList.remove("is-right", "is-wrong"); }); why.classList.remove("is-shown"); } }));
          why.classList.add("is-shown");
          if (!(qi in firsts)) { firsts[qi] = right; PS.store.set(cfg.storeKey + "First", firsts); }
          if (cfg.onScore) cfg.onScore(firsts);
          answered.add(qi); PS.store.set(cfg.storeKey, [...answered]);
          task.set(answered.size);
          if (answered.size >= Q.length) PS.progress.done(cfg.checkId);
        });
        opts.append(b);
      });
      box.append(el("h4", {}, [el("span", { text: String(qi + 1).padStart(2, "0") }), el("span", { html: item.q, style: "color:inherit;font-family:inherit;margin:0" })]), opts, why);
      cfg.root.append(box);
    });
    if (cfg.onScore) cfg.onScore(firsts);
  };
})(window.PS);
