#!/usr/bin/env node
// Compares the .env of each app with its .env.example, so a new variable is noticed instead of missing silently. The
// root .env is for Docker Compose, which names what it lacks itself.
//
//   node scripts/env.mjs check   names the variables an .env does not have; exit code 1 if there are any
//   node scripts/env.mjs sync    adds them, as the example has them, with its comments
//
// A variable that is there but empty is fine: the examples say what empty means, and a service that cannot work without
// it says so when it starts. Values are never printed.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const EXAMPLE = ".env.example";
const NAME = /^(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=/;

export const namesOf = (content) =>
  content.split(/\r?\n/).flatMap((line) => NAME.exec(line)?.[1] ?? []);

/** The variables of an example, each with the comment right above it. */
export function entriesOf(example) {
  const entries = [];
  let comment = [];
  for (const line of example.split(/\r?\n/)) {
    const name = NAME.exec(line)?.[1];
    if (name) entries.push({ name, text: [...comment, line].join("\n") });
    if (line.startsWith("#")) comment.push(line);
    else comment = [];
  }
  return entries;
}

/** The apps with an example. */
const foldersOf = (root) =>
  fs
    .readdirSync(path.join(root, "apps"))
    .map((app) => path.join("apps", app))
    .filter((app) => fs.existsSync(path.join(root, app, EXAMPLE)));

/** What each .env lacks: `[{ file, missing }]`, only those that lack something. */
export function compare(root) {
  return foldersOf(root).flatMap((folder) => {
    const file = path.join(folder, ".env");
    const example = fs.readFileSync(path.join(root, folder, EXAMPLE), "utf8");
    const exists = fs.existsSync(path.join(root, file));
    const known = new Set(exists ? namesOf(fs.readFileSync(path.join(root, file), "utf8")) : []);
    const missing = entriesOf(example).filter(({ name }) => !known.has(name));
    return missing.length > 0 ? [{ file, exists, example, missing }] : [];
  });
}

/** Adds what is missing at the end of each .env; what is there stays as it is. */
export function sync(root) {
  const lacking = compare(root);
  for (const { file, exists, example, missing } of lacking) {
    const target = path.join(root, file);
    if (!exists) {
      fs.writeFileSync(target, example, { mode: 0o600 });
      continue;
    }
    const content = fs.readFileSync(target, "utf8");
    const gap = content === "" || content.endsWith("\n") ? "" : "\n";
    fs.appendFileSync(target, `${gap}\n${missing.map(({ text }) => text).join("\n\n")}\n`);
  }
  return lacking;
}

function main(command) {
  const root = process.cwd();
  if (command !== "check" && command !== "sync") {
    console.error("Usage: node scripts/env.mjs check|sync");
    return 2;
  }
  const lacking = command === "sync" ? sync(root) : compare(root);
  const list = lacking.map(({ file, missing }) => `  ${file}: ${missing.map(({ name }) => name).join(", ")}`);
  if (command === "sync") {
    console.log(list.length ? `Added, fill in what you need:\n${list.join("\n")}` : "Nothing to add.");
    return 0;
  }
  if (list.length === 0) return 0;
  console.error(
    `Variables of .env.example that .env does not have:\n${list.join("\n")}\n\n` +
      "Add them with `pnpm env:sync`, then fill in what you need.",
  );
  return 1;
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = main(process.argv[2]);
}
