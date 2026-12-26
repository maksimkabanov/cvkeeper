// Takes the pictures of resumes the site shows: the first page of every built-in template, in every language of the
// site and every colour of the templates page, drawn by the real renderer from `locales/sample-resume/<locale>.json`. Writes them
// and the module that imports them to `assets/templates/`.
//
// Run it after a template or a sample resume changes: `pnpm --filter web capture:templates`. It needs a built renderer
// (`pnpm build`) and its Chromium (see the root AGENTS.md).
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const WEB = join(dirname(fileURLToPath(import.meta.url)), "..");
const RENDERER = join(WEB, "..", "renderer");
const OUT = join(WEB, "assets", "templates");

// The renderer is an app, not a package: resolve its build and its dependencies from its own folder.
const fromRenderer = createRequire(join(RENDERER, "package.json"));
fromRenderer("reflect-metadata");
const { chromium } = fromRenderer("playwright-core");
const { RenderService } = fromRenderer("./dist/render/render.service.js");
const { TemplateLibrary } = fromRenderer(
  "./dist/templates/template-library.js",
);
const { PRINT_ORIGIN, printRequest } = fromRenderer(
  "./dist/print/print-requests.js",
);

const LOCALES = ["en", "es", "fr", "pt", "ru"];
const COLORS = {
  teal: "#0f766e",
  indigo: "#4338ca",
  rose: "#be123c",
  slate: "#1f2937",
};
/** Width of a saved page; the site shows it at up to half of that. */
const WIDTH = 1000;
const QUALITY = 0.82;
/** Fixed, so "present" and durations do not change between runs. */
const NOW = new Date("2026-12-01T12:00:00Z");

const PORTRAIT = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" width="400" height="400">
  <rect width="400" height="400" fill="#d5e8e4"/>
  <circle cx="310" cy="95" r="120" fill="#c2dcd7"/>
  <path d="M112 190c-12-92 36-136 92-136 62 0 104 46 90 134-4 40 8 60 16 80-60 34-158 34-212 0 12-24 18-44 14-78z" fill="#3b2a26"/>
  <path d="M44 400c4-74 62-104 156-104s152 30 156 104z" fill="#12454a"/>
  <path d="M166 250h68v54c0 22-68 22-68 0z" fill="#d99f7e"/>
  <path d="M150 300l50 52 50-52 18 8-68 92-68-92z" fill="#f4f1ea"/>
  <path d="M138 172c0-56 28-80 62-80s62 24 62 80c0 58-28 98-62 98s-62-40-62-98z" fill="#efba98"/>
  <path d="M132 176c2-60 30-92 72-92 40 0 62 30 64 90-26-10-44-28-54-50-16 28-46 46-82 52z" fill="#3b2a26"/>
  <circle cx="176" cy="188" r="6" fill="#33231f"/><circle cx="226" cy="188" r="6" fill="#33231f"/>
  <path d="M178 226c12 14 34 14 46 0" fill="none" stroke="#a9563f" stroke-width="6" stroke-linecap="round"/>
</svg>`;

const readJson = (...path) => JSON.parse(readFileSync(join(...path), "utf8"));
const bytes = (dataUrl) => Buffer.from(dataUrl.split(",")[1], "base64");

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
});
const studio = await browser.newPage();

/** Redraws a picture at the given width, as the browser encodes it. */
const encode = (source, width, type, quality) =>
  studio.evaluate(
    async ([source, width, type, quality]) => {
      const image = new Image();
      image.src = source;
      await image.decode();
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = Math.round(
        (image.naturalHeight / image.naturalWidth) * width,
      );
      const context = canvas.getContext("2d");
      context.imageSmoothingQuality = "high";
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      return canvas.toDataURL(type, quality);
    },
    [source, width, type, quality],
  );

const photo = await encode(
  `data:image/svg+xml;base64,${Buffer.from(PORTRAIT).toString("base64")}`,
  400,
  "image/jpeg",
  0.9,
);

const library = new TemplateLibrary();
const renderer = new RenderService(library);

/** The first page of a resume as a PNG `data:` URL, at twice its size on screen. */
async function firstPage(locale, templateId, accentColor) {
  const data = readJson(WEB, "locales", "sample-resume", `${locale}.json`);
  data.basics.image = photo;
  const html = renderer.render(
    { templateId, settings: { language: locale, accentColor }, data },
    NOW,
  );
  const context = await browser.newContext({
    bypassCSP: true,
    deviceScaleFactor: 2,
    viewport: { width: 900, height: 1300 },
  });
  try {
    const page = await context.newPage();
    await page.route("**/*", (route) => {
      const target = printRequest(route.request().url());
      if (target.kind === "document")
        return route.fulfill({
          contentType: "text/html; charset=utf-8",
          body: html,
        });
      if (target.kind === "font") return route.fulfill({ path: target.path });
      return route.abort();
    });
    // The paginator posts this message when the pages are ready, as `PrintService` expects too.
    await page.addInitScript(() => {
      window.addEventListener("message", (event) => {
        if (event.data?.type === "cvkeeper:paginated")
          window.__cvkeeperPages = event.data.pages;
      });
    });
    await page.goto(`${PRINT_ORIGIN}/`);
    await page.waitForFunction("window.__cvkeeperPages");
    const png = await page.locator(".pg-page").first().screenshot();
    return `data:image/png;base64,${png.toString("base64")}`;
  } finally {
    await context.close();
  }
}

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });

const shots = [];
for (const locale of LOCALES) {
  for (const { meta } of library.list()) {
    // A template without the colour setting looks the same in every colour.
    const colors =
      "accentColor" in meta.settings ? Object.keys(COLORS) : ["plain"];
    for (const color of colors) {
      const name = `${locale}-${meta.id}-${color}`;
      const page = await firstPage(locale, meta.id, COLORS[color]);
      writeFileSync(
        join(OUT, `${name}.webp`),
        bytes(await encode(page, WIDTH, "image/webp", QUALITY)),
      );
      shots.push({ locale, template: meta.id, color, name });
    }
  }
}

await browser.close();

const variable = (name) =>
  name.replace(/-(\w)/g, (_, letter) => letter.toUpperCase());
const templates = [...new Set(shots.map((shot) => shot.template))];
const tree = LOCALES.map((locale) => {
  const inner = templates.map((template) => {
    const entries = shots
      .filter((shot) => shot.locale === locale && shot.template === template)
      .map((shot) => `      ${shot.color}: ${variable(shot.name)},`);
    return `    ${template}: {\n${entries.join("\n")}\n    },`;
  });
  return `  ${locale}: {\n${inner.join("\n")}\n  },`;
});
writeFileSync(
  join(OUT, "index.ts"),
  `// Written by scripts/capture-templates.mjs. Do not edit.
${shots.map((shot) => `import ${variable(shot.name)} from "./${shot.name}.webp";`).join("\n")}

/** Accent colours of the templates page. */
export const SHOT_COLORS = ${JSON.stringify(COLORS, null, 2)
    .replace(/"(\w+)":/g, "$1:")
    .replace(/"\n}/, '",\n}')} as const;

/** First pages by language, template and colour (\`plain\` for a template without a colour setting). */
export const TEMPLATE_SHOTS = {
${tree.join("\n")}
} as const;
`,
);
console.log(`Wrote ${shots.length} pages`);
