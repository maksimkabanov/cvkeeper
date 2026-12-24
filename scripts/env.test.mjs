import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, test } from "node:test";
import { fileURLToPath } from "node:url";
import { compare, namesOf, sync } from "./env.mjs";

const repository = fileURLToPath(new URL("..", import.meta.url));
const read = (file) => fs.readFileSync(path.join(repository, file), "utf8");

describe("the local .env files", () => {
  let root;
  const env = () => path.join(root, "apps/api/.env");
  const missing = () => compare(root).map(({ file, missing }) => [file, missing.map(({ name }) => name)]);

  beforeEach(() => {
    root = fs.mkdtempSync(path.join(os.tmpdir(), "env-"));
    fs.mkdirSync(path.join(root, "apps/api"), { recursive: true });
    fs.mkdirSync(path.join(root, "apps/web"));
    fs.writeFileSync(path.join(root, "apps/api/.env.example"), "# Intro\n\nURL=\n\n# The key.\n# Two lines.\nKEY=\nS3_ID=1\n");
  });
  afterEach(() => fs.rmSync(root, { recursive: true, force: true }));

  test("names what is missing; empty counts as there, a comment does not", () => {
    fs.writeFileSync(env(), 'URL=\n#KEY=x\nOTHER="a\nb"\n');
    assert.deepEqual(missing(), [["apps/api/.env", ["KEY", "S3_ID"]]]);
  });

  test("adds what is missing with its comments and keeps the rest", () => {
    fs.writeFileSync(env(), "URL=mine");
    sync(root);
    assert.equal(fs.readFileSync(env(), "utf8"), "URL=mine\n\n# The key.\n# Two lines.\nKEY=\n\nS3_ID=1\n");
    assert.deepEqual(missing(), []);
    assert.deepEqual(sync(root), []);
  });

  test("starts a new .env from the example, for the owner only", () => {
    assert.equal(missing().length, 1);
    sync(root);
    assert.deepEqual(missing(), []);
    assert.equal(fs.statSync(env()).mode & 0o777, 0o600);
  });
});

/** The variables a service gets in a compose file. */
function serviceVariables(file, service) {
  const lines = read(file).split("\n");
  const start = lines.indexOf(`  ${service}:`);
  assert.ok(start >= 0, `${file} has no service ${service}`);
  const length = lines.slice(start + 1).findIndex((line) => /^ {0,2}[^\s#]/.test(line));
  return lines
    .slice(start + 1, length < 0 ? undefined : start + 1 + length)
    .flatMap((line) => /^\s+- ([A-Z0-9_]+)=/.exec(line)?.[1] ?? []);
}

describe("the variables of the repository", () => {
  const sorted = (names) => [...new Set(names)].sort();
  // Set by the compose file itself, of no use on a developer machine
  const PRODUCTION_ONLY = ["SENTRY_RELEASE"];
  // The mail server of the stack takes mail without a login and from MAIL_FROM
  const NOT_IN_PRODUCTION = ["OWN_SMTP_USER", "OWN_SMTP_PASS", "OWN_MAIL_FROM"];

  for (const app of ["api", "auth", "renderer", "web"]) {
    test(`production gives ${app} what its .env.example names`, () => {
      const given = serviceVariables("deploy/docker-compose.yml", app).filter((name) => !PRODUCTION_ONLY.includes(name));
      const named = namesOf(read(`apps/${app}/.env.example`)).filter((name) => !NOT_IN_PRODUCTION.includes(name));
      assert.deepEqual(sorted(given), sorted(named));
    });

    for (const file of ["docker-compose.yml", "docker-compose.prod.yml"]) {
      test(`${file} gives ${app} every variable that production requires`, () => {
        const given = serviceVariables(file, app);
        const needed = read("deploy/docker-compose.yml").match(/\$\{([A-Z0-9_]+):\?/g).map((name) => name.slice(2, -2));
        const production = serviceVariables("deploy/docker-compose.yml", app).filter((name) => needed.includes(name));
        assert.deepEqual(production.filter((name) => !given.includes(name)), []);
      });
    }
  }

  test("setup.sh writes every variable that production requires", () => {
    const required = [...read("deploy/docker-compose.yml").matchAll(/\$\{([A-Z0-9_]+):\?/g)].map(([, name]) => name);
    const keys = namesOf(execFileSync("node", [path.join(repository, "scripts/generate-jwt-keys.mjs")], { encoding: "utf8" }));
    const written = [...read("deploy/setup.sh").matchAll(/echo "([A-Z0-9_]+)=/g)].map(([, name]) => name);
    assert.deepEqual(sorted(required).filter((name) => ![...keys, ...written].includes(name)), []);
  });
});
