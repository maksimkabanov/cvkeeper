#!/usr/bin/env node
// Compares the .env of each app with its .env.example, so a new variable is noticed instead of missing silently. The
// root .env is for Docker Compose, which names what it lacks itself.
//
//   node scripts/env.mjs check   names the variables an .env does not have; exit code 1 if there are any
//   node scripts/env.mjs sync    adds them, as the example has them, with its comments
//   node scripts/env.mjs tidy    leaves in each .env, and in the root one, only what is in use, each variable once
//   node scripts/env.mjs tidy <deploy folder>    the same for the .env of a server, by what the files there name
//
// `tidy` keeps the file as it was in the folder it names, outside of the repository.
//
// A variable that is there but empty is fine: the examples say what empty means, and a service that cannot work without
// it says so when it starts. Values are never printed.
import fs from "node:fs";
import os from "node:os";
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

/** The lines of an .env in blocks: a variable with the comments right above it and a value of several lines, or other lines. */
function blocksOf(content) {
  const blocks = [];
  let comment = [];
  const lines = content.replace(/\n$/, "").split("\n");
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const name = NAME.exec(line)?.[1];
    if (!name) {
      if (line.startsWith("#")) comment.push(line);
      else {
        blocks.push({ text: [...comment, line] });
        comment = [];
      }
      continue;
    }
    const value = [line];
    const quote = /=\s*(["'`])/.exec(line)?.[1];
    if (quote && !line.slice(line.indexOf(quote) + 1).includes(quote)) {
      const end = lines.findIndex((each, at) => at > i && each.includes(quote));
      if (end > 0) {
        value.push(...lines.slice(i + 1, end + 1));
        i = end;
      }
    }
    const empty = /=\s*(""|'')?\s*$/.test(value.join("\n"));
    blocks.push({ name, empty, value, text: [...comment, ...value] });
    comment = [];
  }
  if (comment.length) blocks.push({ text: comment });
  return blocks;
}

/**
 * The .env with only the variables of `known`, each once: the last one counts, as for dotenv and compose. `from` is
 * another .env, whose values take the place of what is missing or empty here, and of `always`.
 */
export function tidied(content, known, { from = "", always = [] } = {}) {
  const others = new Map(blocksOf(from).filter(({ name }) => name).map((block) => [block.name, block]));
  const blocks = blocksOf(content);
  const last = new Map(blocks.flatMap(({ name }, at) => (name ? [[name, at]] : [])));
  const removed = new Set();
  const moved = [];
  const kept = blocks.flatMap((block, at) => {
    const { name } = block;
    if (!name) return [block.text];
    if (!known.has(name) || last.get(name) !== at) {
      removed.add(name);
      return [];
    }
    const other = others.get(name);
    if (!other || other.empty || !(block.empty || always.includes(name))) return [block.text];
    moved.push(name);
    return [[...block.text.slice(0, block.text.length - block.value.length), ...other.value]];
  });
  for (const [name, other] of others) {
    if (last.has(name) || !known.has(name)) continue;
    moved.push(name);
    kept.push(["", ...other.text]);
  }
  const text = kept.flat().join("\n").replace(/\n{3,}/g, "\n\n").trim();
  return { text: `${text}\n`, removed: [...removed], moved };
}

const NAMES = /\b[A-Z][A-Z0-9_]{2,}\b/g;
const readAll = (folder, wanted) =>
  fs
    .readdirSync(folder)
    .filter((file) => wanted.test(file))
    .map((file) => fs.readFileSync(path.join(folder, file), "utf8"))
    .join("\n");

/** Tidies one file; keeps the earlier one in `backup`. */
function tidyFile(file, known, backup, options) {
  if (!fs.existsSync(file)) return;
  const content = fs.readFileSync(file, "utf8");
  const { text, removed, moved } = tidied(content, known, options);
  const list = [moved.length && `took over ${moved.join(", ")}`, removed.length && `removed ${removed.join(", ")}`];
  console.log(`${file}: ${list.filter(Boolean).join("; ") || "nothing to change"}`);
  if (text === content) return;
  const copy = path.join(backup, file.replace(/[\\/]/g, "_"));
  fs.mkdirSync(backup, { recursive: true, mode: 0o700 });
  fs.writeFileSync(copy, content, { mode: 0o600 });
  // In place, so that the file keeps its owner and mode
  fs.writeFileSync(file, text);
}

/** `backup` is a folder for the files as they were. */
export function tidy(root, backup, deployFolder) {
  if (deployFolder) {
    // Everything the files there mention, so nothing that a script reads is lost; compose reads some by itself
    const mentioned = new Set(readAll(deployFolder, /\.(yml|sh)$/).match(NAMES));
    const file = path.join(deployFolder, ".env");
    const known = namesOf(fs.readFileSync(file, "utf8")).filter((name) => mentioned.has(name) || /^(COMPOSE|DOCKER)_/.test(name));
    return tidyFile(file, new Set(known), backup);
  }
  // auth was an app of its own: its variables are those of api now
  const old = path.join(root, "apps/auth/.env");
  const from = fs.existsSync(old) ? fs.readFileSync(old, "utf8") : "";
  for (const folder of foldersOf(root)) {
    const known = new Set(namesOf(fs.readFileSync(path.join(root, folder, EXAMPLE), "utf8")));
    const isApi = path.basename(folder) === "api";
    // The public key must be the one of the private key
    tidyFile(path.join(root, folder, ".env"), known, backup, isApi ? { from: withoutDatabase(from), always: ["JWT_PUBLIC_KEY"] } : {});
  }
  const compose = readAll(root, /^docker-compose.*\.yml$/).match(/\$\{[A-Z0-9_]+/g) ?? [];
  tidyFile(path.join(root, ".env"), new Set(compose.map((name) => name.slice(2))), backup);
  if (!from) return;
  fs.mkdirSync(backup, { recursive: true, mode: 0o700 });
  fs.writeFileSync(path.join(backup, "apps_auth_.env"), from, { mode: 0o600 });
  fs.rmSync(old);
  console.log(`${old}: removed, its variables are in apps/api/.env`);
}

/** Each service had a database of its own; api keeps its. */
const withoutDatabase = (content) =>
  blocksOf(content)
    .filter(({ name }) => name && name !== "DATABASE_URL")
    .map(({ text }) => text.join("\n"))
    .join("\n");

function main(command, folder) {
  const root = process.cwd();
  if (command === "tidy") {
    const backup = path.join(process.env.ENV_BACKUP ?? os.homedir(), `cvkeeper-env-${new Date().toISOString().replace(/[:.]/g, "-")}`);
    tidy(root, backup, folder);
    if (fs.existsSync(backup)) console.log(`The files as they were: ${backup}`);
    return 0;
  }
  if (command !== "check" && command !== "sync") {
    console.error("Usage: node scripts/env.mjs check|sync|tidy");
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
  process.exitCode = main(process.argv[2], process.argv[3]);
}
