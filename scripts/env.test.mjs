import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, test } from "node:test";
import { fileURLToPath } from "node:url";
import { compare, namesOf, sync, tidied, tidy } from "./env.mjs";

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

describe("tidying an .env", () => {
  const known = new Set(["A", "B", "KEY"]);

  test("keeps each known variable once, the last one, with its comments", () => {
    const { text, removed } = tidied("# Secrets\n\n# Old\nA=1\n# Gone\nX=9\n# New\nA=2\nB=\n", known);
    assert.equal(text, "# Secrets\n\n# New\nA=2\nB=\n");
    assert.deepEqual(removed, ["A", "X"]);
  });

  test("takes over what is missing or empty, never what is set, but for the named ones", () => {
    const from = 'A=other\nB=other\nKEY="two\nlines"\nX=1\n';
    const { text, moved } = tidied("A=mine\n# Empty\nB=\n", known, { from });
    assert.equal(text, 'A=mine\n# Empty\nB=other\n\nKEY="two\nlines"\n');
    assert.deepEqual(moved, ["B", "KEY"]);
    assert.match(tidied("A=mine\n", known, { from, always: ["A"] }).text, /^A=other$/m);
  });

  test("leaves a value of several lines whole and changes nothing the second time", () => {
    const content = "KEY='-----BEGIN\nX=not a variable\nEND-----'\nB=2\n";
    assert.equal(tidied(content, known).text, content);
  });

  test("moves the .env of auth into that of api, without its database, and keeps the files as they were", () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "env-"));
    const write = (file, text) => {
      fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
      fs.writeFileSync(path.join(root, file), text);
    };
    write("apps/api/.env.example", "DATABASE_URL=\nJWT_PUBLIC_KEY=\nJWT_PRIVATE_KEY=\n");
    write("apps/api/.env", "DATABASE_URL=api\nJWT_PUBLIC_KEY=stale\nGONE=1\n");
    write("apps/auth/.env", "DATABASE_URL=auth\nJWT_PUBLIC_KEY=pair\nJWT_PRIVATE_KEY=pair\n");
    const backup = path.join(root, "backup");
    try {
      tidy(root, backup);
      const written = fs.readFileSync(path.join(root, "apps/api/.env"), "utf8");
      assert.equal(written, "DATABASE_URL=api\nJWT_PUBLIC_KEY=pair\n\nJWT_PRIVATE_KEY=pair\n");
      assert.equal(fs.existsSync(path.join(root, "apps/auth/.env")), false);
      assert.equal(fs.readdirSync(backup).length, 2);
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });

  test("on a server keeps what a file of the deploy folder names", () => {
    const folder = fs.mkdtempSync(path.join(os.tmpdir(), "env-"));
    fs.writeFileSync(path.join(folder, "docker-compose.yml"), "- A=${API_DB_PASSWORD}\n");
    fs.writeFileSync(path.join(folder, "deployer.sh"), "from_env_file DEPLOY_BRANCH\n");
    fs.writeFileSync(path.join(folder, ".env"), "API_DB_PASSWORD=1\nAUTH_DB_PASSWORD=2\nDEPLOY_BRANCH=main\nCOMPOSE_FILE=x\n");
    try {
      tidy(folder, path.join(folder, "backup"), folder);
      assert.equal(fs.readFileSync(path.join(folder, ".env"), "utf8"), "API_DB_PASSWORD=1\nDEPLOY_BRANCH=main\nCOMPOSE_FILE=x\n");
    } finally {
      fs.rmSync(folder, { recursive: true, force: true });
    }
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

  for (const app of ["api", "renderer", "web"]) {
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
