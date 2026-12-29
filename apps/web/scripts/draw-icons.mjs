// Draws `app/favicon.ico`, `app/apple-icon.png` and the pictures of `app/manifest.ts` (`assets/icons/`) from
// `app/icon.svg`, the sign of the site (`logo.tsx` of `@repo/ui`).
//
// Run it after the sign changes: `pnpm --filter web draw:icons`. It needs the renderer's Chromium (see the root
// AGENTS.md).
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const APP = join(dirname(fileURLToPath(import.meta.url)), "..", "app");
const ICONS = join(APP, "..", "assets", "icons");
const fromRenderer = createRequire(
  join(APP, "..", "..", "renderer", "package.json"),
);
const { chromium } = fromRenderer("playwright-core");

/** Behind the sign where a system allows no transparency. */
const BACKGROUND = "#eff5f3";

const svg = readFileSync(join(APP, "icon.svg")).toString("base64");
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
});
const page = await browser.newPage();

/** The sign as a square PNG, with `padding` around it on `background`. */
async function draw(size, { padding = 0, background = "transparent" } = {}) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<!DOCTYPE html><style>
    body { margin: 0; background: ${background}; }
    img { display: block; box-sizing: border-box; width: ${size}px; height: ${size}px; padding: ${padding}px; }
  </style><img src="data:image/svg+xml;base64,${svg}">`);
  return page.screenshot({ type: "png", omitBackground: true });
}

/** An .ico file: a header, an entry of 16 bytes for each picture, then the PNG files themselves. */
function ico(pictures) {
  const head = Buffer.alloc(6 + 16 * pictures.length);
  head.writeUInt16LE(1, 2);
  head.writeUInt16LE(pictures.length, 4);
  let offset = head.length;
  pictures.forEach(({ size, png }, index) => {
    const entry = 6 + 16 * index;
    head.writeUInt8(size, entry);
    head.writeUInt8(size, entry + 1);
    head.writeUInt16LE(1, entry + 4);
    head.writeUInt16LE(32, entry + 6);
    head.writeUInt32LE(png.length, entry + 8);
    head.writeUInt32LE(offset, entry + 12);
    offset += png.length;
  });
  return Buffer.concat([head, ...pictures.map(({ png }) => png)]);
}

const pictures = [];
for (const size of [16, 32, 48]) pictures.push({ size, png: await draw(size) });
writeFileSync(join(APP, "favicon.ico"), ico(pictures));

// iOS puts the icon on a home screen without transparency.
writeFileSync(
  join(APP, "apple-icon.png"),
  await draw(180, { padding: 24, background: BACKGROUND }),
);

// Android and Chrome take the large ones from the manifest.
mkdirSync(ICONS, { recursive: true });
for (const size of [192, 512])
  writeFileSync(join(ICONS, `${size}.png`), await draw(size));
// Android cuts this one to its own shape: only a circle of 80% of the width is sure to stay, so the sign fits into it.
writeFileSync(
  join(ICONS, "maskable-512.png"),
  await draw(512, { padding: 74, background: BACKGROUND }),
);
await browser.close();
