import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";
import { fingerprint } from "./fingerprint.mjs";

const PAGE = "apps/web/app/page.tsx";
const FILES = {
  [PAGE]: [
    "// The first page",
    'const site = "https://example.com"; // where it lives',
    "/** Its text. */",
    "export const Page = () => (",
    "  <p>",
    "    {/* a greeting */}",
    "    Hello // world {`${site} /* kept */`}",
    "  </p>",
    ");",
    'export const lazy = () => import(/* @vite-ignore */ "./lazy");',
    "",
  ].join("\n"),
  "apps/web/app/page.spec.tsx": "test('page', () => {});\n",
  "apps/api/test/queue.e2e-spec.ts": "test('queue', () => {});\n",
  "apps/api/migrations/1/migration.sql": "SELECT 1;\n",
  "apps/api/Dockerfile": "FROM node:22\n",
  "apps/e2e/tests/account.spec.ts": "test('account', () => {});\n",
  "deploy/deployer.sh": "exit 0\n",
  "pnpm-lock.yaml": "a: 1\n",
  "README.md": "Read me\n",
};

let root;
let original;

function git(...args) {
  execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.com", "-c", "commit.gpgsign=false", ...args], {
    cwd: root,
    stdio: "pipe",
  });
}

function commit(files) {
  for (const [file, text] of Object.entries(files)) {
    mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
    writeFileSync(path.join(root, file), text);
  }
  git("add", "-A");
  git("commit", "--allow-empty", "--no-verify", "-m", "change");
}

/** The hash after one change, which is taken back. */
function hashWith(files) {
  commit(files);
  const result = fingerprint(root);
  git("reset", "--hard", "HEAD~1");
  return result;
}

const inPage = (from, to) => {
  assert.ok(FILES[PAGE].includes(from));
  return { [PAGE]: FILES[PAGE].replace(from, to) };
};

before(() => {
  root = mkdtempSync(path.join(tmpdir(), "cvkeeper-fingerprint-"));
  git("init", "-q");
  commit(FILES);
  original = fingerprint(root);
});

after(() => rmSync(root, { recursive: true, force: true }));

for (const [name, files] of [
  ["a changed line comment", inPage("The first page", "The page people see first")],
  ["a comment that grew by a line", inPage("// The first page", "// The first page,\n// which people see")],
  ["a removed comment at the end of a line", inPage(" // where it lives", "")],
  ["a changed doc comment", inPage("Its text.", "What it says.")],
  ["a changed comment in JSX", inPage("a greeting", "says hello")],
  ["a document", { "README.md": "Read me first\n" }],
  ["a unit test", { "apps/web/app/page.spec.tsx": "test('other', () => {});\n" }],
  ["an e2e test of a service", { "apps/api/test/queue.e2e-spec.ts": "test('other', () => {});\n" }],
  ["the deployer", { "deploy/deployer.sh": "exit 1\n" }],
]) {
  test(`${name} does not count`, () => assert.equal(hashWith(files), original));
}

for (const [name, files] of [
  ["code", inPage("example.com", "example.org")],
  ["text in JSX that looks like a comment", inPage("// world", "// people")],
  ["a template string that looks like a comment", inPage("/* kept */", "/* changed */")],
  ["a removed comment in JSX, which joins lines", inPage("{/* a greeting */}", "")],
  ["a comment for the bundler", inPage("/* @vite-ignore */ ", "")],
  ["a file that cannot be parsed", inPage("export const Page = () => (", "export const Page = ( => (")],
  ["a new file", { "apps/web/app/new.ts": "" }],
  ["a new file of an unknown kind", { "something.new": "1\n" }],
  ["a migration", { "apps/api/migrations/1/migration.sql": "SELECT 2;\n" }],
  ["a Dockerfile", { "apps/api/Dockerfile": "FROM node:24\n" }],
  ["the lock file", { "pnpm-lock.yaml": "a: 2\n" }],
  ["a browser test", { "apps/e2e/tests/account.spec.ts": "test('other', () => {});\n" }],
]) {
  test(`${name} counts`, () => assert.notEqual(hashWith(files), original));
}
