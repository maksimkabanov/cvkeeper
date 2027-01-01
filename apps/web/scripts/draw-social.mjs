// Draws the pictures that social networks and messengers show under a link of the site, `assets/social/<locale>.jpg`:
// the title of the home page and its picture, vacancies with the papers made for each.
//
// Run it after `home.hero` or `home.vacancies` of the dictionaries changes: `pnpm --filter web draw:social`. It needs the Chromium of the
// renderer (`docs/development.md`).
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const WEB = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(WEB, "assets", "social");
const LOCALES = ["en", "es", "ru"];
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
  const { hero, vacancies } = JSON.parse(
    readFileSync(join(WEB, "locales", `${locale}.json`), "utf8"),
  ).home;
  const paper = (label, resume) =>
    `<div class="paper"><div><b></b><i></i><i class="${resume ? "changed" : ""}"></i><i></i></div>${label}</div>`;
  const rows = vacancies.rows
    .slice(0, 3)
    .map(
      ({ title, company }) =>
        `<li><p><strong>${title}</strong><br>${company}</p>${paper(vacancies.resume, true)}${paper(vacancies.letter)}</li>`,
    )
    .join("");

  await page.setContent(`<!DOCTYPE html><style>
    @font-face { font-family: G; font-weight: 100 900; src: url(data:font/woff2;base64,${cyrillic}); unicode-range: U+0400-04FF; }
    @font-face { font-family: G; font-weight: 100 900; src: url(data:font/woff2;base64,${latin}); unicode-range: U+0000-02FF, U+2000-206F; }
    body { margin: 0; width: 1200px; height: 630px; overflow: hidden; position: relative; font-family: G; background: #0d2623; color: #fff; }
    .logo { position: absolute; left: 64px; top: 52px; font-size: 34px; font-weight: 650; letter-spacing: -0.03em; }
    h1 { position: absolute; left: 64px; top: 142px; width: 530px; margin: 0; font-size: 56px; line-height: 1.1; letter-spacing: -0.04em; font-weight: 650; }
    h1 span { color: #ffe27a; }
    section { position: absolute; left: 632px; top: 64px; width: 504px; height: 502px; box-sizing: border-box; padding: 30px 32px 0; border-radius: 24px; background: #fff; color: #10201e; }
    h2 { margin: 0; font-size: 28px; letter-spacing: -0.02em; }
    ul { margin: 6px 0 0; padding: 0; list-style: none; }
    li { display: flex; align-items: center; gap: 12px; height: 132px; border-top: 1px solid #dfe9e6; }
    li:first-child { border-top: 0; }
    p { flex: 1; margin: 0; font-size: 20px; line-height: 1.4; color: #55706b; }
    strong { font-size: 23px; line-height: 1.25; font-weight: 600; color: #10201e; }
    .paper { width: 92px; text-align: center; font-size: 17px; color: #55706b; }
    .paper div { width: 44px; height: 60px; box-sizing: border-box; margin: 0 auto 5px; padding: 11px 8px; border: 1px solid #d3dfdc; border-radius: 4px; box-shadow: 0 3px 8px rgb(13 38 35 / 0.12); }
    .paper b, .paper i { display: block; height: 4px; margin-bottom: 6px; border-radius: 4px; background: #d3dfdc; }
    .paper b { width: 70%; height: 5px; background: #56686a; }
    .paper .changed { height: 7px; background: #ffe27a; }
  </style>
  <div class="logo">cvkeeper</div>
  <h1>${hero.title} <span>${hero.titleAccent}</span></h1>
  <section><h2>${vacancies.title}</h2><ul>${rows}</ul></section>`);
  await page.evaluate(() => document.fonts.ready);
  writeFileSync(
    join(OUT, `${locale}.jpg`),
    await page.screenshot({ type: "jpeg", quality: 88 }),
  );
}
await browser.close();
console.log(`Wrote ${LOCALES.length} pictures`);
