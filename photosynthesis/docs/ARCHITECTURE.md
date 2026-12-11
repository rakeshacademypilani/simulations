# Photosynthesis: experience architecture

An immersive, browser-based learning experience about photosynthesis.
Developed by Xpertise Resources Private Limited.

The page opens straight from `index.html`, so it can be double-clicked, copied to a USB stick, or put on any web server. It needs no build step and no internet connection: three.js and all photographs are bundled.

---

## 1. The experience: a museum of eight chambers

The journey is a sequence of **chambers**, like the rooms of a science museum. Each chamber moves one step deeper, from the whole leaf down to molecules, and then back out to the real world.

| # | Chamber | Phase | What the learner does |
|---|---------|-------|-----------------------|
| 1 | What is photosynthesis? | **1 (built)** | Explore a real leaf, take the equation apart, run the two-stage model, zoom from leaf to chloroplast, explore the 3D chloroplast |
| 2 | Light and pigments | **2 (built)** | Probe absorption spectra and the action spectrum, run Engelmann's 1882 experiment, separate pigments by chromatography and measure Rf |
| 3 | Inside the leaf | **2 (built)** | Follow CO₂, water, O₂ and sucrose through a real leaf section; control a stoma with light and drought |
| 4 | The chloroplast | **2 (built)** | Place each step in its compartment on the 3D model, calculate thylakoid membrane area, weigh the endosymbiosis evidence |
| 5 | Light-dependent reactions | **3 (built)** | Light PSII and PSI separately in a flux-balance model of the chain (jam it, run cyclic flow, read ATP : NADPH), repeat Jagendorf's 1966 acid-bath experiment and its control |
| 6 | The Calvin cycle | **3 (built)** | Run fixation, reduction, export and regeneration molecule by molecule with a live carbon audit; explore photorespiration against CO₂ and temperature (Γ* from Bernacchi et al. 2001) |
| 7 | Limiting factors lab | **4 (built)** | Pondweed bubble-count experiment (lamp distance with 1/d², hydrogencarbonate, water-bath temperature), a results table, graphs plotted from the learner's own readings, model curves, quiz |
| 8 | Check your understanding | **4 (built)** | Order the path of a carbon atom and an oxygen atom, a ten-question final challenge scored on first attempts, and a printable journey summary |

Chamber 1 is deliberately broad: it introduces the ideas that chambers 2–8 go deeper into.

### Principles

- **Real evidence first.** Photographs and micrographs are real and credited, with honest captions. "Colour added" is stated where colour was added. The 3D model is labelled as a model, and parts drawn larger than life are marked "Drawn enlarged".
- **Every interaction teaches.** Each control changes something a learner can reason about. Checkpoints are earned by observing an outcome (for example, the Calvin cycle actually stopping in the dark), never by scrolling past.
- **One page, three depths.** *Explore* (plain words), *Understand* (scientific terms and mechanism) and *Master* (molecules, numbers, evidence) share one page. Classes 8–12 can use the same experience without any class labels.
- **Scientific guard rails.**
  - Absorption spectra (pigments in solvent) and the action spectrum (living cells) are kept apart as different measurements.
  - The Engelmann simulation is not scripted: bacteria take a biased random walk up the O₂ gradient and the crowding emerges.
  - Every simulation that is speeded up or schematic says so on screen.
  - G3P, not glucose, is presented as the Calvin cycle's product.
  - The O₂ comes from water (Ruben and Kamen, 1941).
  - "Dark reactions" is explicitly corrected.
  - Stoichiometry (3 ATP and 2 NADPH per CO₂) appears in Master.

---

## 2. Files

```
photosynthesis/
  index.html                  Page structure and content for every chamber
  css/
    tokens.css                Design tokens: colour, type, spacing, motion
    base.css                  Reset, typography, top bar, rail, hero, sections
    components.css            Reusable components (buttons, panels, tags, 3D host, quiz, journey…)
    chamber-intro.css         Styles specific to chamber 1
    chamber-light.css         Chamber 2 (chamber-leaf.css: 3, chamber-chloro.css: 4, chamber-lightrx.css: 5, chamber-calvin.css: 6, chamber-factors.css: 7 and 8)
  js/
    core/ps.js                Namespace PS: helpers, events, storage, depth, progress
    core/nav.js               Navigation: depth controls, rail, scroll spy, journey panel, photos
    core/scene-host.js        Lazy-loading three.js host with loading/fallback states
    core/canvas.js            Shared 2D canvas host for simulations
    core/quiz.js              Shared checkpoint quiz
    content/chambers.js       The chamber registry and photo credits (PS.MEDIA)
    content/chloroplast-parts.js  Text for each chloroplast structure at the three depths
    content/spectra.js        Pigment absorption curves, action spectrum, wavelength colours
    content/lab-model.js      Pondweed rate model (PS.lab) shared by chambers 7 and 8
    scenes/chloroplast.js     The 3D chloroplast scene
    chambers/*.js             intro-*: chamber 1 · light-*: 2 · leaf-*: 3 · chloro-*: 4 · lightrx-*: 5 · calvin-*: 6 · factors-lab: 7 · review: 8
  vendor/three.min.js         three.js r147 (MIT), loaded only when a 3D scene is near
  assets/img/                 Photographs (licences in chambers.js and on the page)
```

Scripts are **plain classic scripts** (not ES modules), because modules do not load from `file://`. Everything hangs off one global, `window.PS`.

---

## 3. Core APIs

### Modules

```js
PS.module("my-feature", function () { /* runs once, after the DOM is ready */ });
```
`PS.start()` (at the end of `index.html`) runs every module. If one module throws an error, the error is logged and the others still run.

### Depth

```js
PS.depth();                       // "explore" | "understand" | "master"
PS.pick({ explore, understand, master });   // text for the current depth
PS.on("depth", d => rerender());  // react when the learner changes depth
```
In HTML, `data-show="understand master"` shows an element only at those depths. The body carries the class `depth-<name>`.

### Progress

```js
PS.progress.done("c1-parts");     // mark a checkpoint (shows a toast once)
PS.progress.isDone("c1-parts");
const t = PS.task(el, 6); t.set(n);   // the "3/6" task chip in a section heading
```
Checkpoints are declared per chamber in `content/chambers.js`. The ring in the top bar and the journey panel update automatically. Progress is stored in `localStorage` under `ps-photosynthesis-v1`.

### Storage and events

```js
PS.store.get(key, fallback); PS.store.set(key, value);
PS.on(name, fn); PS.emit(name, data);
```

### 2D simulations

```js
const view = PS.canvasView(canvas, { animate: true, draw(ctx, W, H, dt, t) { /* step + draw */ } });
view.request();        // redraw once (for still charts)
view.animate(false);   // stop the loop
```
Sharp text, resizing and pausing when off-screen are handled for every simulation.

### Quizzes

```js
PS.quiz({ root, task, checkId: "c5-quiz", storeKey: "quiz5Answered",
  questions: [{ q: "…", o: ["right answer", "…"], a: 0, why: "…" }] });
```
Options are shuffled on each visit; every answer shows its explanation.

### 3D scenes

```js
const api = PS.SceneHost.mount(hostEl, ctx => PS.scenes.myScene(ctx, opts), {
  label: "Accessible description", loadingText: "Building…"
});
api.whenReady(instance => { /* call the scene's own methods */ });
```
The factory receives `{ THREE, renderer, host, canvas, reducedMotion }` and returns `{ scene, camera, update(dt, t), resize(w, h), ...yourMethods }`.

What SceneHost does for every scene:
- **Loading:** loads three.js only when the host comes within 400 px of the screen, showing a spinner and progress bar while it loads.
- **Fallbacks:** shows a clear message if WebGL is unavailable.
- **Performance:** renders only while the scene is visible and the tab is active. It caps pixel density at 1.75 and drops to 1 if frames are slow, which keeps school PCs smooth.

---

## 4. How to add a chamber (for example, Phase 2: Light and pigments)

1. **Content:** in `content/chambers.js`, give the chamber an `anchor` (such as `"#ch-light"`) and its list of `checks`. The journey panel now treats it as open.
2. **Markup:** in `index.html`, add `<article class="chamber" id="ch-light" data-chamber-title="Chamber 2">` after chamber 1. Give each section `id` and `data-rail="Short name"`; the side rail and scroll spy pick these up automatically.
3. **Styles:** add `css/chamber-light.css` and link it.
4. **Behaviour:** add `js/chambers/light-*.js`, each file registering a `PS.module(...)`. Load them before `PS.start()`.
5. **3D:** if the chamber needs 3D, add `js/scenes/<name>.js` that defines `PS.scenes.<name>`, then mount it with `PS.SceneHost`.
6. **Evidence:** add any new photograph to `assets/img/` and `PS.MEDIA`, with its credit and licence.

The roadmap cards at the end of the page and the journey panel are generated from the registry, so they update themselves.

---

## 5. Visual identity

| Token | Use |
|-------|-----|
| Forest and charcoal (`--forest-*`, `--charcoal-*`) | Backgrounds, a dark "museum at night" stage |
| Botanical green (`--leaf-*`) | Life, the Calvin cycle, success |
| Sunlight gold (`--sun-*`) | Light energy, the light-dependent reactions, primary actions |
| Subtle cyan (`--cyan-*`) | Measurement, scale, water/O₂, scientific notes |

Two stage colours are used consistently everywhere: gold means the light-dependent reactions and green means the Calvin cycle. Display type is Palatino (a museum-label feel); interface text is Segoe UI; numbers and units are monospaced.

---

## 6. Performance and accessibility

- Only one WebGL context per page section. The scale journey's last level hands over to the 3D model instead of opening a second one.
- The canvas simulation and 3D scene pause when off-screen or when the tab is hidden.
- `prefers-reduced-motion` turns off non-essential motion: the hero drift, auto-rotation and smooth scrolling.
- All controls work by keyboard:
  - the depth selector uses arrow keys;
  - the 3D model uses arrows and +/−;
  - the journey panel traps focus and closes with Esc.
- Each selection is announced through an `aria-live` region.

---

## 7. Phase 3 models (chambers 5 and 6)

- **Electron transport (`lightrx-chain.js`).** Pools: reduced plastoquinone, reduced plastocyanin, lumen proton level (0–1). Fluxes: PSII = light × oxidised PQ; b₆f = reduced PQ × oxidised PC × (slowed by a steep gradient); PSI = light × reduced PC; cyclic = 38% of PSI electrons returned to PQ. Stoichiometry: 1 H⁺ per electron from water, 2 per electron at b₆f, 14 H⁺ per 3 ATP. Verified steady states: linear flow 12 H⁺ per O₂ and ATP : NADPH 1.29; with cyclic flow 1.81; PSII alone fills PQ and PC to 100% and stops.
- **Jagendorf (`lightrx-jag.js`).** Lumen pH relaxes towards the buffer pH; ATP rate ∝ (buffer pH − lumen pH − 0.4) when ADP + Pᵢ are present.
- **Calvin cycle (`calvin-cycle.js`).** Whole-molecule pools; the carbon audit 5·RuBP + 3·PGA + 3·G3P + 3·exported = 15 + CO₂ fixed holds after every step. One turn exporting one G3P costs 9 ATP + 6 NADPH.
- **Photorespiration (`calvin-rubisco.js`).** vₒ/v꜀ = 2Γ*÷C꜀ with C꜀ ≈ 0.65 × air CO₂; net CO₂ kept per 100 reactions = v꜀ − ½vₒ. `PS.photoresp(ppm, T)` is exposed for the Phase 4 limiting-factors lab.
- **Guard rail:** never write `*/` inside a header comment (for example in a formula such as `Γ*/Cc`); it ends the comment and breaks the whole script.

---

## 8. Phase 4 (chambers 7 and 8)

- **Lab model (`content/lab-model.js`, `PS.lab`).** Relative light = 100 × (10/d)². Light-limited rate J = 60·I/(I + 400) with I = 15 × relative light; Calvin capacity Vc = 60·2^((T−25)/10)·(c + 0.01)/(c + 0.13); co-limited gross rate is the smaller root of 0.95P² − (J + Vc)P + J·Vc = 0, times a heat-damage factor 1/(1 + e^((T−36)/2.5)); respiration 3·2^((T−25)/10) is subtracted. Checked: 10 cm, 1%, 25 °C ≈ 38 bubbles/min; 60 cm ≈ 3; 0.1% plateaus near 24; optimum about 25–28 °C; zero at 40 °C. `PS.lab.limiting()` names the limiting factor for the narration.
- **Bubble counts** are a Poisson process at the model's mean rate, in simulated time 7.5× real (one minute takes 8 s). Readings persist in `PS.store("labRows")`.
- **Task checks** look for a controlled series in the learner's own readings: light = 4 or more distances spanning at least 30 cm at one CO₂ and temperature; CO₂ = 3 or more concentrations at one distance and temperature; temperature = 4 or more temperatures from ≤20 °C to ≥35 °C.
- **Quiz scoring.** `PS.quiz` accepts `onScore(firsts)`, where `firsts` records whether the first answer to each question was right (stored as `<storeKey>First`).
- **Journey summary** (8.3) re-renders on every `progress` event. Printing adds `body.print-summary`, and print CSS shows only that section in black on white.
