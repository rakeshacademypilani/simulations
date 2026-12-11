# CLAUDE.md — Journey of a Seed

Interactive 3D biology experience (seed dormancy → young seedling) for school students, by Xpertise Resources Private Limited. Version 1.0 is complete (phases 1–7).

## Hard rules

- **Single file.** Everything lives in `index.html`; keep it that way. The only external pieces are `vendor/three.min.js` (Three.js **r128**, UMD, global `THREE`) and Google Fonts.
- **Three.js r128 APIs only**: `outputEncoding`/`sRGBEncoding`, `PMREMGenerator.fromScene`, `onBeforeCompile` shader injection. Do not upgrade Three without re-testing every 3D view.
- **Scientific accuracy is non-negotiable.** Don't invent processes or exaggerate for drama. State simplifications. No fixed germination days anywhere except the lab, which has explicitly stated assumptions.
- **No randomness in lab outcomes.** `LabRules` is deterministic.
- **Preserve working features.** Change the smallest thing; re-run `tests/smoke_test.py` after edits.
- No class or grade labels (such as "Classes 8–12") anywhere in the experience.
- No company branding, logo or "Designed & Developed by" credits anywhere in the experience (removed at the owner's request, December 2026).
- Visual system: near-black/forest green ground, cream text, gold `#e2b65c` accent, cyan `#74c9c2` only for scientific labels. Fonts: Fraunces (titles), Manrope (everything else).

## Code map (all inside one `<script>`, wrapped in `{ }`; search for `MODULE:`)

| Module | Role |
|---|---|
| Content | `UNITS` (7 chapters + 5 explorations: text, questions, answers, terms, notes), `GLOSSARY`, `PHASES` |
| Diagrams | SVG plates; `kidney()`/`kp()` give the bean outline used everywhere |
| Progress / Nav / Glossary / Views / Router | Hash routing (`#home`, `#journey`, `#chapter-1…7`, `#lab`, `#underground`, `#time-machine`, `#comparison`, `#assessment`) |
| SeedKit | The one bean shape (`shp`), seed-coat shader (`COAT`), `dome()`/`face()` halves, shared noise `N` |
| Scene | Landing 3D scene (own renderer); `pause()`/`resume()` when a chapter's 3D view is active |
| STRUCT | Info-panel text for every selectable part (keys used by chips, labels, picking) |
| Viewer | Shared specimen renderer: orbit/zoom/pinch, picking, tracked HTML labels, adaptive quality |
| Models.bean / Models.maize | Ch 1–2 (external, dissect, x-ray) |
| Models.imbibe, Microscope, CellEngine, Models.engine | Ch 3–4 |
| Models.plant | One growing seedling driven by development value `d` (0–1) via keyframes `KF`; modes `section`, `world`, `bare`; species `bean`/`pea` |
| GROW + GrowUI | Ch 5–7 and Underground (stops, ranges, focus) |
| LabRules, LAB, Models.lab, LabUI | Germination laboratory |
| Models.pair, TimeUI, CompareUI, QUIZ, AssessUI | Time machine, comparison, assessment |
| `LIVE` | Route id → controller with `html(u)`, `mount(u)`, `unmount()`, optional `details(u)` |
| App | Boot: loads Three (local, then CDN), WebGL check, fallback |

## Patterns

- A page's interactive part is a controller in `LIVE`. `Views.liveUnit` renders `html()`; `Router` calls `unmountLive()` then `mount()`.
- A 3D model returns `{root, pickables, labels, floorY, minR, maxR, view, update(dt), highlight(k), dispose()}` and is passed to `Viewer.mount(stage, labelLayer, model, onPick)`.
- Labels are `{k, name, obj, local, vis(), side?}`; `k` must exist in `STRUCT` to show info.
- New glossary terms used in `terms` arrays must exist in `GLOSSARY` (the smoke test checks this).
- Browser storage is used only for per-device conveniences, always inside try/catch.

## Ideas not yet built

Hindi labels, teacher presentation mode for flat panels, WebXR.
