// The files of staging and the setup of both stacks, with stand-ins for docker, git and openssl.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, test } from "node:test";

const read = (file) => fs.readFileSync(new URL(file, import.meta.url), "utf8");
const production = read("./docker-compose.yml");
const staging = read("./docker-compose.staging.yml");

/** The text of every service of a compose file, by name. */
function services(compose) {
  const [, ...parts] = compose.slice(compose.indexOf("\nservices:")).split(/^ {2}(?=[a-z]+:$)/m);
  return Object.fromEntries(parts.map((part) => [part.slice(0, part.indexOf(":")), part]));
}

test("staging is a project of its own", () => {
  assert.match(staging, /^name: cvkeeper-staging$/m);
  assert.match(production, /^name: cvkeeper-prod$/m);
});

test("staging limits every service of production that it runs, and has no others", () => {
  const limited = services(staging);

  assert.deepEqual(Object.keys(limited).sort(), Object.keys(services(production)).sort());
  for (const [name, service] of Object.entries(limited)) {
    if (service.includes("profiles: [production-only]")) continue;
    assert.match(service, /^ {4}mem_limit: /m, name);
    assert.match(service, /^ {4}cpus: /m, name);
  }
});

test("staging publishes ports to the server itself only, and pins its images", () => {
  for (const [port] of staging.matchAll(/^ {6}- "[\d.:]+"$/gm)) assert.match(port, /"127\.0\.0\.1:/);
  for (const [, image] of staging.matchAll(/^ {4}image: (\S+)$/gm)) assert.match(image, /@sha256:[0-9a-f]{64}$/);
});

test("unreleased features are on in staging, and off in production unless its .env turns them on", () => {
  assert.match(services(staging).api, /^ {6}TAILORING_ENABLED: "true"$/m);
  assert.match(services(production).api, /^ {6}- TAILORING_ENABLED=\$\{TAILORING_ENABLED:-\}$/m);
  assert.match(services(staging).api, /^ {6}COMPANIES_ENABLED: "true"$/m);
  assert.match(services(production).api, /^ {6}- COMPANIES_ENABLED=\$\{COMPANIES_ENABLED:-\}$/m);
});

let root;
const env = () => path.join(root, "deploy/.env");

beforeEach(() => {
  root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "setup-")));
  for (const dir of ["bin", "deploy"]) fs.mkdirSync(path.join(root, dir));
  fs.writeFileSync(path.join(root, "deploy/setup.sh"), read("./setup.sh"), { mode: 0o755 });
  const standIns = {
    openssl: "echo random",
    git: `for last; do :; done
case "$*" in
  "reset "*) echo "$last" > "${root}/head" ;;
  "rev-parse HEAD") sed 's|origin/|tip-of-|' "${root}/head" ;;
esac`,
    docker: `echo "$* $IMAGE_TAG" >> "${root}/calls"
case "$1" in
  ps) cat "${root}/running" 2>/dev/null ;;
  run) for name in JWT_PUBLIC_KEY JWT_PRIVATE_KEY JWT_REFRESH_SECRET RENDERER_KEY; do echo "$name=key"; done ;;
esac
exit 0`,
  };
  for (const [name, body] of Object.entries(standIns)) {
    fs.writeFileSync(path.join(root, "bin", name), `#!/bin/sh\n${body}\n`, { mode: 0o755 });
  }
});
afterEach(() => fs.rmSync(root, { recursive: true, force: true }));

function setup(...args) {
  const { status, stdout } = spawnSync(path.join(root, "deploy/setup.sh"), args, {
    encoding: "utf8",
    env: { PATH: `${path.join(root, "bin")}:${process.env.PATH}` },
  });
  return { status, stdout };
}
const calls = () => fs.readFileSync(path.join(root, "calls"), "utf8");
const started = () => calls().includes("compose up");

test("sets staging up with everything but the tunnel's token, then starts it", () => {
  assert.match(setup("staging").stdout, /Put the Cloudflare Tunnel token/);
  const written = fs.readFileSync(env(), "utf8");
  const required = [...production.matchAll(/\$\{([A-Z0-9_]+):\?/g)].map(([, name]) => name);
  for (const name of required.filter((name) => name !== "TUNNEL_TOKEN")) {
    assert.match(written, new RegExp(`^${name}=.+`, "m"));
  }
  assert.match(written, /^COMPOSE_FILE=docker-compose\.yml:docker-compose\.staging\.yml$/m);
  assert.doesNotMatch(written, /resend/i);
  assert.equal(started(), false);

  fs.appendFileSync(env(), "TUNNEL_TOKEN=token\n");
  assert.equal(setup("staging").status, 0);
  assert.match(calls(), /^compose up -d sha-tip-of-main$/m);
});

test("production starts with the released commit, not with the latest of main, or with the pinned one", () => {
  setup();
  fs.appendFileSync(env(), "TUNNEL_TOKEN=token\nSMTP_PASS=key\n");
  assert.equal(setup().status, 0);
  assert.match(calls(), /^compose up -d sha-tip-of-production$/m);

  fs.appendFileSync(env(), "IMAGE_TAG=sha-pinned\n");
  assert.equal(setup().status, 0);
  assert.match(calls(), /^compose up -d sha-pinned$/m);
});

test("production follows its own branch, asks for its mail key and gets nothing of staging", () => {
  setup();
  const written = fs.readFileSync(env(), "utf8");
  assert.doesNotMatch(written, /staging|COMPOSE_FILE/);
  assert.match(written, /^DEPLOY_BRANCH=production$/m);
  assert.match(written, /^SMTP_HOST=smtp\.resend\.com$/m);

  fs.appendFileSync(env(), "TUNNEL_TOKEN=token\n");
  assert.match(setup().stdout, /Put the Resend API key/);
  assert.equal(started(), false);
});

test("does not start one stack with the .env of the other", () => {
  setup("staging");
  fs.appendFileSync(env(), "TUNNEL_TOKEN=token\n");

  assert.match(setup().stdout, /is of staging, not of production/);
  assert.equal(started(), false);
});

test("does not take over a stack that runs from another checkout", () => {
  fs.writeFileSync(path.join(root, "running"), "/home/deploy/cvkeeper-deploy/deploy\n");

  const { status, stdout } = setup();
  assert.equal(status, 1);
  assert.match(stdout, /already runs from \/home\/deploy\/cvkeeper-deploy\/deploy/);
  assert.equal(fs.existsSync(env()), false);
});
