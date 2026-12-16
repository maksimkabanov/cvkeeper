import { nextJsConfig } from "@repo/eslint-config/next-js";
import globals from "globals";

export default [
  ...nextJsConfig,
  {
    // Run by hand in Node; parts of them run inside a page
    files: ["scripts/**/*.mjs"],
    languageOptions: { globals: { ...globals.node, ...globals.browser } },
    rules: { "turbo/no-undeclared-env-vars": "off" },
  },
];
