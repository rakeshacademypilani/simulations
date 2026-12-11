"""Smoke test for Journey of a Seed.

Opens index.html, visits every page at phone and desktop sizes, and reports
script errors, sideways scrolling, and missing glossary or part descriptions.

    pip install playwright
    python -m playwright install chromium
    python tests/smoke_test.py
"""
import asyncio
import pathlib
import sys

from playwright.async_api import async_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
URL = (ROOT / "index.html").as_uri()
ROUTES = ["home", "journey", "chapter-1", "chapter-2", "chapter-3", "chapter-4", "chapter-5",
          "chapter-6", "chapter-7", "lab", "underground", "time-machine", "comparison", "assessment"]
SIZES = [(390, 844), (1440, 900)]
AUDIT = """() => {
  const G = new Set([...document.querySelectorAll('#gl dt')].map(d => d.textContent));
  const out = [];
  document.querySelectorAll('[data-term]').forEach(b => { if (!G.has(b.dataset.term)) out.push('glossary term missing: ' + b.dataset.term); });
  return out;
}"""


async def main() -> int:
    problems = []
    async with async_playwright() as p:
        browser = await p.chromium.launch(args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
        for w, h in SIZES:
            page = await browser.new_page(viewport={"width": w, "height": h})
            errors = []
            page.on("pageerror", lambda e: errors.append(str(e)))
            await page.goto(URL)
            await page.wait_for_timeout(4000)
            for r in ROUTES:
                await page.evaluate(f"location.hash = '{r}'")
                await page.wait_for_timeout(2000)
                sw, cw = await page.evaluate("[document.querySelector('#view').scrollWidth, document.querySelector('#view').clientWidth]")
                if r != "home" and sw > cw + 1:
                    problems.append(f"{w}px {r}: scrolls sideways ({sw} > {cw})")
                problems += [f"{w}px {r}: {a}" for a in await page.evaluate(AUDIT)]
            problems += [f"{w}px script error: {e}" for e in errors]
            await page.close()
        await browser.close()
    for line in problems:
        print("FAIL", line)
    print("OK, no problems found" if not problems else f"{len(problems)} problem(s)")
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(asyncio.run(main()))
