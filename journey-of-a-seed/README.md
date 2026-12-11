# Journey of a Seed

**From a Dormant Seed to a Young Seedling**
An Interactive Biology Learning Experience for school students.
Designed & Developed by Xpertise Resources Private Limited. Version 1.0 (December 2026).

## Run it

Open `index.html` in Chrome, Edge or Firefox. There is no build step and no server.

- **Offline:** the 3D library is included in `vendor/`, so the page works without internet. Only the two Google Fonts (Fraunces, Manrope) need a connection; offline, the page falls back to Georgia and the system sans-serif.
- **Local server (optional):** `python -m http.server 8000` in this folder, then open http://localhost:8000.
- **Hosting:** upload the whole folder (keep `vendor/` next to `index.html`), for example to GitHub Pages.

## What is inside

| Part | Address | What students do |
|---|---|---|
| Opening scene | `#home` | Cinematic 3D bean seed in moist soil |
| Journey map | `#journey` | Chapters, explorations, progress |
| Ch 01 Meet the Dormant Seed | `#chapter-1` | Rotate and zoom a 3D seed; hilum, micropyle, testa; x-ray to find the embryo |
| Ch 02 Explore Inside the Seed | `#chapter-2` | Dissect the bean (remove coat, open cotyledons); embryo axis; maize section |
| Ch 03 Imbibition | `#chapter-3` | Soil-water slider, wetting front, swelling, microscope view, uptake graph |
| Ch 04 Biological Engine | `#chapter-4` | Five steps: stores, enzymes, transport, respiration, growth (cell view and 3D) |
| Ch 05 First Root | `#chapter-5` | Time-lapse: radicle, root cap, elongation zone, root hairs, laterals |
| Ch 06 Shoot Emerges | `#chapter-6` | Hypocotyl hook; bean (epigeal) vs pea (hypogeal) |
| Ch 07 Young Seedling | `#chapter-7` | True leaves, food-source shift, final cinematic scene |
| Germination Laboratory | `#lab` | Experiments A–D (water, oxygen, temperature, light): predict, run, compare |
| Underground World | `#underground` | 3D soil with particles, water films, air spaces and roots |
| Time Machine | `#time-machine` | Eight milestones, x-ray view, compare two stages |
| Epigeal vs Hypogeal | `#comparison` | Bean and pea side by side |
| Assessment | `#assessment` | 16 questions, six types, topic-wise score |

## Folder

```
journey-of-a-seed/
  index.html              the whole application (HTML, CSS, JS in one file)
  vendor/three.min.js     Three.js r128 (MIT licence, see three-LICENSE.txt)
  tests/smoke_test.py     opens every page and reports script errors
  README.md               this file
  CLAUDE.md               notes for Claude Code when working on this project
```

## Saved data

Progress, laboratory results and assessment scores are kept in the browser's local storage on each device (keys `jos.progress.v1`, `jos.lab.v1`, `jos.quiz.v1`, `jos.quiz.v1.best`). **Chapters → Reset experience** clears them.

## Scientific simplifications (also listed in the app)

- Growth is an illustrative sequence; real timing depends on species, temperature and moisture.
- Soil is cut away and the seed sown shallow, so root and shoot are visible together.
- Molecules, cells and soil particles are simplified symbols, not to scale.
- The maize grain is a flat stained section; pea leaves are shown without tendrils.
- Laboratory results follow fixed, stated rules for bean seeds, not measurements.

## Testing

```
pip install playwright
python -m playwright install chromium
python tests/smoke_test.py
```

Before classroom use, try it once on a real school computer and interactive flat panel. The heaviest 3D scene is the Underground World. The 3D views lower their own quality if the computer is slow, and every page falls back to diagrams if 3D graphics are unavailable.
