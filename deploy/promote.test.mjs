// Runs promote.sh in real git repositories; docker is a stand-in that knows the images of the commits in $ROOT/pushed.
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, test } from "node:test";
import { fileURLToPath } from "node:url";

const script = fileURLToPath(new URL("./promote.sh", import.meta.url));
let root;
let first;
let second;
const at = (...parts) => path.join(root, ...parts);
const git = (...args) =>
  execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.com", ...args], {
    cwd: at("clone"),
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"],
  }).trim();
const commit = (message) => {
  git("commit", "--allow-empty", "-m", message);
  return git("rev-parse", "HEAD");
};
const production = () => git("ls-remote", "origin", "refs/heads/production").split("\t")[0];

function promote(...args) {
  const { status, stdout, stderr } = spawnSync("sh", [script, ...args], {
    cwd: at("clone"),
    encoding: "utf8",
    env: { ...process.env, PATH: `${at("bin")}:${process.env.PATH}`, ROOT: root },
  });
  return { status, output: stdout + stderr };
}

beforeEach(() => {
  root = fs.mkdtempSync(path.join(os.tmpdir(), "promote-"));
  fs.mkdirSync(at("bin"));
  fs.writeFileSync(at("bin/docker"), '#!/bin/sh\ngrep -q "^${3##*:sha-}$" "$ROOT/pushed"\n', { mode: 0o755 });
  execFileSync("git", ["init", "--quiet", "--bare", "-b", "main", at("origin")]);
  execFileSync("git", ["clone", "--quiet", at("origin"), at("clone")], { stdio: "ignore" });
  git("switch", "-c", "main");
  fs.mkdirSync(at("clone/deploy"));
  fs.copyFileSync(new URL("./docker-compose.yml", import.meta.url), at("clone/deploy/docker-compose.yml"));
  git("add", ".");
  first = commit("first");
  second = commit("second");
  git("push", "origin", "main");
  fs.writeFileSync(at("pushed"), `${first}\n${second}\n`);
});
afterEach(() => fs.rmSync(root, { recursive: true, force: true }));

test("releases the latest commit of main, and an older one before it", () => {
  assert.equal(promote(first).status, 0);
  assert.equal(production(), first);

  assert.match(promote().output, /second/);
  assert.equal(production(), second);
  assert.match(promote().output, /already at/);
});

test("never moves production back", () => {
  promote();

  assert.match(promote(first).output, /not before/);
  assert.equal(production(), second);
});

test("refuses a commit without images", () => {
  fs.writeFileSync(at("pushed"), `${first}\n`);

  const { status, output } = promote();
  assert.equal(status, 1);
  assert.match(output, /has not pushed these images.*cvkeeper-api.*cvkeeper-web/);
  assert.equal(production(), "");
});

test("refuses a commit that is not on main, and anything that is not a commit id", () => {
  const stray = commit("stray");
  fs.appendFileSync(at("pushed"), `${stray}\n`);

  assert.match(promote(stray).output, /is not on main/);
  for (const name of ["main", "--all", "abc", "HEAD~1"]) assert.match(promote(name).output, /is not a commit id/);
  assert.equal(production(), "");
});
