// Draws the pictures that social networks and messengers show under a link of the site, `assets/social/<locale>.jpg`:
// the title of the home page and its example, one resume with a version of it for a job.
//
// Run it after `home.hero` of the dictionaries changes: `pnpm --filter web draw:social`. It needs the Chromium of the
// renderer (`docs/development.md`).
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const WEB = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(WEB, "assets", "social");
const LOCALES = ["en", "es", "fr", "pt", "ru"];
/** The first job of the example, as `lib/version-example.ts` orders it. */
const FACTS = [0, 1, 2, 5];
const SKILLS = [0, 1, 2, 3];
const MATCHED = 2;

const { chromium } = createRequire(join(WEB, "..", "renderer", "package.json"))(
  "playwright-core",
);
const font = (subset) =>
  readFileSync(
    createRequire(import.meta.url).resolve(
      `@fontsource-variable/geist/files/geist-${subset}-wght-normal.woff2`,
    ),
  ).toString("base64");
const latin = font("latin");
const cyrillic = font("cyrillic");

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
});
// The size these sites ask for
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
mkdirSync(OUT, { recursive: true });

for (const locale of LOCALES) {
  const { hero } = JSON.parse(
    readFileSync(join(WEB, "locales", `${locale}.json`), "utf8"),
  ).home;
  const { example } = hero;
  const marked = (texts, order, tag) =>
    order
      .map((item, place) => {
        const text = texts[item];
        return `<${tag}>${place < MATCHED ? `<mark>${text}</mark>` : text}</${tag}>`;
      })
      .join("");

  await page.setContent(`<!DOCTYPE html><style>
    @font-face { font-family: G; font-weight: 100 900; src: url(data:font/woff2;base64,${cyrillic}); unicode-range: U+0400-04FF; }
    @font-face { font-family: G; font-weight: 100 900; src: url(data:font/woff2;base64,${latin}); unicode-range: U+0000-02FF, U+2000-206F; }
    body { margin: 0; width: 1200px; height: 630px; overflow: hidden; position: relative; font-family: G; background: #0d2623; color: #fff; }
    .logo { position: absolute; left: 64px; top: 56px; font-size: 34px; font-weight: 650; letter-spacing: -0.03em; }
    h1 { position: absolute; left: 64px; top: 160px; width: 560px; margin: 0; font-size: 63px; line-height: 1.08; letter-spacing: -0.045em; font-weight: 650; }
    h1 span { color: #ffe27a; }
    .sheet { position: absolute; left: 640px; top: 70px; width: 500px; height: 600px; box-sizing: border-box; padding: 40px; border-radius: 10px; background: #fff; color: #10201e; font-size: 21px; line-height: 1.35; transform: rotate(2deg); }
    .back { transform: rotate(-4deg); background: #dfe9e6; }
    b { display: block; font-size: 36px; letter-spacing: -0.03em; }
    i { display: block; margin: 26px 0 8px; font-style: normal; font-size: 17px; font-weight: 650; color: #0f766e; text-transform: uppercase; }
    mark { background: #ffe27a; color: #0d2623; border-radius: 4px; padding: 1px 6px; margin-left: -6px; -webkit-box-decoration-break: clone; }
    u { display: inline-block; margin-right: 20px; text-decoration: none; }
    p { margin: 0 0 10px; }
  </style>
  <div class="logo">cvkeeper</div>
  <h1>${hero.title}<br><span>${hero.titleAccent}</span></h1>
  <div class="sheet back"></div>
  <div class="sheet"><b>${example.person}</b><mark>${example.jobs[0].title}</mark>
    <i>${example.skillsTitle}</i>${marked(example.skills, SKILLS, "u")}
    <i>${example.experienceTitle}</i>${marked(example.facts, FACTS, "p")}
  </div>`);
  await page.evaluate(() => document.fonts.ready);
  writeFileSync(
    join(OUT, `${locale}.jpg`),
    await page.screenshot({ type: "jpeg", quality: 88 }),
  );
}
await browser.close();
console.log(`Wrote ${LOCALES.length} pictures`);
