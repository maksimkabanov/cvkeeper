#!/usr/bin/env node
// Prints a hash of everything in HEAD that can change the result of the browser tests. CI skips them when a run with the
// same hash has already passed (browser-tests in .github/workflows/ci.yml). Needs a clean checkout.
//
// Every file counts unless it is listed here as having no effect, so a new kind of file runs the tests. Comments in
// TypeScript do not count, except those that tools read.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync, realpathSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

/** Files that neither the images, nor the compose files of the tests, nor the tests themselves use. */
const NO_EFFECT = [
  /\.md$/,
  /^(\.claude|\.vscode|deploy|docs)\//,
  // Unit tests; those of apps/e2e are the browser tests
  /^(?!apps\/e2e\/).*\.spec\.tsx?$/,
  /^apps\/(api|auth)\/test\//,
];

/** Comments that change what a compiler or a bundler does. A line that only looks like one costs a run, nothing more. */
const DIRECTIVE = /@vite-|@ts-|@jsx|[@#]__[A-Z_]+__|^\s*\/\/\/|webpack[A-Z]\w*\s*:|turbopack[A-Z]\w*\s*:/;

/**
 * The text and the empty expressions of JSX in their order. The printer drops `{}` and `{/* ... *\/}`, but they decide
 * whether a line break next to them becomes a space.
 */
function jsxTextOf(source) {
  const parts = [];
  const visit = (node) => {
    if (ts.isJsxText(node)) parts.push(JSON.stringify(node.text));
    else if (ts.isJsxExpression(node) && !node.expression) parts.push("{}");
    ts.forEachChild(node, visit);
  };
  visit(source);
  return parts;
}

/** The code of a TypeScript file without its comments, or the whole text when it cannot be parsed. */
export function codeOf(file, text) {
  const kind = file.endsWith(".tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS;
  const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, false, kind);
  if (source.parseDiagnostics.length > 0) return text;
  const directives = text.split("\n").filter((line) => DIRECTIVE.test(line));
  return [ts.createPrinter({ removeComments: true }).printFile(source), ...jsxTextOf(source), ...directives].join("\n");
}

export function fingerprint(root) {
  const tree = execFileSync("git", ["ls-tree", "-r", "-z", "HEAD"], {
    cwd: root,
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
  });
  const hash = createHash("sha256");
  for (const entry of tree.split("\0").filter(Boolean)) {
    const [description, file] = entry.split("\t");
    if (NO_EFFECT.some((pattern) => pattern.test(file))) continue;
    const [mode, , blob] = description.split(" ");
    const isCode = /\.tsx?$/.test(file) && mode.startsWith("100");
    const content = isCode
      ? createHash("sha256").update(codeOf(file, readFileSync(path.join(root, file), "utf8"))).digest("hex")
      : blob;
    hash.update(`${mode} ${content} ${file}\0`);
  }
  return hash.digest("hex");
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  console.log(fingerprint(path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..")));
}
