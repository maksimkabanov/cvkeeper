import { defineConfig } from "tsup";

export default defineConfig([
  {
    // Pure layout algorithm, for tests and for anyone who wants the types.
    entry: { index: "src/index.ts" },
    format: ["cjs"],
    dts: true,
    clean: false,
  },
  {
    // Script the renderer inlines into every resume page.
    entry: { browser: "src/browser.ts" },
    format: ["iife"],
    minify: true,
    clean: false,
  },
]);
