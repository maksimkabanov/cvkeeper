// Runs deployer.sh with stand-ins for docker, git and wget, so the tests need neither Docker nor a network.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, test } from "node:test";
import { fileURLToPath } from "node:url";

const compose = fs.readFileSync(new URL("./docker-compose.yml", import.meta.url), "utf8");
const images = [...compose.matchAll(/^ {4}image: (\S+)$/gm)].map(([, image]) => image);
const isOurs = (image) => image.startsWith("ghcr.io/maksimkabanov/");

test("pins the images of others by digest, so a new push of a tag restarts nothing", () => {
  const others = images.filter((image) => !isOurs(image));

  assert.ok(others.some((image) => image.startsWith("postgres:")));
  assert.deepEqual(others.filter((image) => !/:[^@]+@sha256:[0-9a-f]{64}$/.test(image)), []);
});

test("gives our images no default tag that exists, so `docker compose up` by hand fails", () => {
  const ours = images.filter(isOurs);

  assert.ok(ours.length > 0);
  assert.deepEqual(ours.filter((image) => !image.endsWith(":${IMAGE_TAG:-only-the-deployer-starts-this}")), []);
});

test("limits the log of every service, but for those that a change would stop", () => {
  const services = compose.split(/^services:$/m)[1].split(/^networks:$/m)[0].split(/^(?= {2}\w+:$)/m).slice(1);
  const unlimited = services.filter((service) => !service.includes("\n    logging: *logging\n"));

  assert.ok(services.length > 10);
  assert.deepEqual(unlimited.map((service) => service.trim().split(":")[0]), ["postgres", "mail", "deployer"]);
});

const script = fileURLToPath(new URL("./deployer.sh", import.meta.url));

// One service, `web`; its containers are files that hold "<config hash> <image id>". Line N of $ROOT/rounds is what
// round N sees: the commit of the branch, the health of a new container and, optionally, a value that SETTING in .env
// (part of the configuration of `web`) gets before that round.
const STAND_INS = {
  apk: "exit 0",
  df: `printf 'Filesystem 1024-blocks Used Available Capacity Mounted on\\noverlay 100 0 0 %s%% /\\n' "$(cat "$ROOT/disk-used")"`,
  git: `for last; do :; done
case "$*" in
  *"fetch "*) echo "$last" >> "$ROOT/branches" ;;
  *"rev-parse origin/"*) sed -n "$(cat "$ROOT/round")p" "$ROOT/rounds" | cut -d' ' -f1 ;;
  *rev-parse*HEAD*) cat "$ROOT/head" ;;
  *rev-parse*) echo "$last" ;;
  *"reset "*) echo "$last" > "$ROOT/head" ;;
  *"show "*) cat "$ROOT/deploy/docker-compose.yml" ;;
  *"remote get-url"*) echo https://github.com/owner/repo.git ;;
esac`,
  sleep: `[ "$1" = 999 ] || exit 0
next=$(($(cat "$ROOT/round") + 1)); echo "$next" > "$ROOT/round"
setting=$(sed -n "\${next}p" "$ROOT/rounds" | cut -d' ' -f3)
[ -z "$setting" ] || echo "SETTING=$setting" >> .env
[ "$next" -le "$(wc -l < "$ROOT/rounds")" ] || kill "$PPID"`,
  wget: `for url; do :; done
while [ $# -gt 1 ]; do
  case "$1" in --post-data) body=$2 ;; --header) echo "$2" >> "$ROOT/headers" ;; esac
  shift
done
echo "$url $body" >> "$ROOT/calls"
[ ! -e "$ROOT/github-down" ] || exit 1
echo "{\\"id\\":7,\\"statuses_url\\":\\"https://api.github.com/repos/owner/repo/deployments/7/statuses\\"}"`,
  docker: `tag=\${IMAGE_TAG:-$(sed -n 's/^IMAGE_TAG=//p' .env)}
setting=$(sed -n 's/^SETTING=/-/p' .env | tail -n 1)
for last; do :; done
case "$*" in
  "compose config") printf 'name: test\\nservices:\\n  web:\\n    image: web:%s\\n' "$tag" ;;
  "compose config --services") printf 'web\\ndeployer\\n' ;;
  "compose config --hash "*) echo "web hash-$tag$setting" ;;
  "compose config --images") echo "web:$tag" ;;
  *"-f - config --images") [ ! -e "$ROOT/invalid-compose" ] || exit 1 ;;
  "compose ps --all --quiet web") ls "$ROOT/containers" ;;
  "compose pull "*) [ ! -e "$ROOT/pull-fails" ] || exit 1 ;;
  "compose up"*--scale*) echo "hash-$tag$setting id-web:$tag" > "$ROOT/containers/$tag$setting" ;;
  "image inspect"*) echo "id-$last" ;;
  "image prune"*) echo "$*" >> "$ROOT/prunes" ;;
  inspect*compose.project*) cat "$ROOT/own-project" 2>/dev/null || echo test ;;
  inspect*config-hash*) cat "$ROOT/containers/$last" ;;
  inspect*State*) echo "running $(sed -n "$(cat "$ROOT/round")p" "$ROOT/rounds" | cut -d' ' -f2)" ;;
  inspect*) echo "/$last" ;;
  "rm "*) rm "$ROOT/containers/$last" ;;
esac`,
};

let root;
const at = (...parts) => path.join(root, ...parts);

beforeEach(() => {
  root = fs.mkdtempSync(path.join(os.tmpdir(), "deployer-"));
  for (const dir of ["bin", "containers", "deploy"]) fs.mkdirSync(at(dir));
  for (const [name, body] of Object.entries(STAND_INS)) {
    fs.writeFileSync(at("bin", name), `#!/bin/sh\n${body}\n`, { mode: 0o755 });
  }
  running("old");
  fs.writeFileSync(at("disk-used"), "30");
  fs.writeFileSync(at("head"), "old\n");
  composeFile("");
  envFile("GITHUB_DEPLOY_TOKEN=secret");
});

afterEach(() => fs.rmSync(root, { recursive: true, force: true }));

const envFile = (content) => fs.writeFileSync(at("deploy", ".env"), `${content}\n`);
const composeFile = (content) => fs.writeFileSync(at("deploy", "docker-compose.yml"), content);
const running = (commit) =>
  fs.writeFileSync(at("containers", `sha-${commit}`), `hash-sha-${commit} id-web:sha-${commit}\n`);
const branches = () => [...new Set(fs.readFileSync(at("branches"), "utf8").trim().split("\n"))];
const calls = () => fs.readFileSync(at("calls"), "utf8");
const containers = () => fs.readdirSync(at("containers"));

function deploy(...rounds) {
  fs.writeFileSync(at("rounds"), rounds.map((round) => `${round}\n`).join(""));
  fs.writeFileSync(at("round"), "1\n");
  const { stdout, signal } = spawnSync("sh", [script], {
    cwd: at("deploy"),
    encoding: "utf8",
    timeout: 20_000,
    env: {
      PATH: `${at("bin")}:${process.env.PATH}`,
      ROOT: root,
      DEPLOY_INTERVAL: "999",
      DEPLOY_RETRY_ROUNDS: "0",
    },
  });
  assert.equal(fs.readFileSync(at("round"), "utf8").trim(), String(rounds.length + 1), `${signal}: ${stdout}`);
  return stdout;
}

// What GitHub was told: "create <commit>" and the states that followed
function reports() {
  if (!fs.existsSync(at("calls"))) return [];
  return fs
    .readFileSync(at("calls"), "utf8")
    .trim()
    .split("\n")
    .map((line) => {
      const [url, body] = [line.slice(0, line.indexOf(" ")), JSON.parse(line.slice(line.indexOf(" ")))];
      if (url === "https://api.github.com/repos/owner/repo/deployments") return `create ${body.ref}`;
      assert.equal(url, "https://api.github.com/repos/owner/repo/deployments/7/statuses");
      return body.state === "failure" ? `failure: ${body.description}` : body.state;
    });
}

test("reports a deploy from start to success", () => {
  deploy("new healthy");

  assert.deepEqual(containers(), ["sha-new"]);
  assert.deepEqual(reports(), ["create new", "in_progress", "success"]);
  assert.match(fs.readFileSync(at("headers"), "utf8"), /^Authorization: Bearer secret$/m);
});

test("follows and reports to production without settings of its own, so a lost line never releases main", () => {
  deploy("new healthy");

  assert.deepEqual(branches(), ["production"]);
  assert.match(calls(), /"environment":"production"/);
  assert.match(calls(), /"environment_url":"https:\/\/cvkeeper\.maxkab\.com"/);
});

test("follows the branch and reports to the environment that .env names", () => {
  envFile(
    "GITHUB_DEPLOY_TOKEN=secret\nDEPLOY_BRANCH=main\nDEPLOY_ENVIRONMENT=staging\nDEPLOY_SITE_URL=https://staging.example.com",
  );
  deploy("new healthy");

  assert.deepEqual(containers(), ["sha-new"]);
  assert.deepEqual(branches(), ["main"]);
  assert.match(calls(), /"environment":"staging"/);
  assert.match(calls(), /"environment_url":"https:\/\/staging\.example\.com"/);
  assert.doesNotMatch(calls(), /maxkab/);
});

test("removes old images after a deploy that worked, and none but ours", () => {
  deploy("new unhealthy");
  assert.equal(fs.existsSync(at("prunes")), false);

  deploy("new healthy");
  const all = fs
    .readFileSync(at("prunes"), "utf8")
    .split("\n")
    .filter((args) => / -\w*a/.test(args));
  assert.equal(all.length, 1);
  assert.match(all[0], /--filter label=org\.opencontainers\.image\.source=https:\/\/github\.com\/owner\/repo /);
  assert.match(all[0], /--filter until=168h$/);
});

const pruned = () =>
  fs.existsSync(at("prunes")) ? [...fs.readFileSync(at("prunes"), "utf8").matchAll(/until=(\w+)/g)].map(([, age]) => age) : [];

test("keeps images for a shorter time when the disk is short", () => {
  fs.writeFileSync(at("disk-used"), "75");
  const log = deploy("new healthy");

  assert.deepEqual(pruned(), ["24h"]);
  assert.match(log, /75% of the disk is used/);
});

test("removes old images once when pulls fail on a full disk, and none while there is space", () => {
  fs.writeFileSync(at("pull-fails"), "");
  // The registry is away: the images here are all there is for a rollback
  fs.writeFileSync(at("disk-used"), "94");
  deploy("new healthy");
  assert.deepEqual(pruned(), []);

  fs.writeFileSync(at("disk-used"), "95");
  deploy("new healthy", "new healthy");
  assert.deepEqual(pruned(), ["24h"]);
  assert.deepEqual(containers(), ["sha-old"]);
});

test("reports nothing when there is nothing to change", () => {
  deploy("old healthy", "old healthy");

  assert.deepEqual(reports(), []);
});

test("reports a failure with the service, and the next try on the same deployment", () => {
  deploy("new unhealthy", "new healthy");

  assert.deepEqual(containers(), ["sha-new"]);
  assert.deepEqual(reports(), [
    "create new",
    "in_progress",
    "failure: Not updated: web",
    "in_progress",
    "success",
  ]);
});

test("reports each commit as a deployment of its own", () => {
  deploy("new healthy", "newer healthy");

  assert.deepEqual(reports(), [
    "create new",
    "in_progress",
    "success",
    "create newer",
    "in_progress",
    "success",
  ]);
});

test("applies an edit of .env without a new commit, once", () => {
  const log = deploy("old healthy", "old healthy edited", "old healthy");

  assert.deepEqual(containers(), ["sha-old-edited"]);
  assert.deepEqual(reports(), ["create old", "in_progress", "success"]);
  assert.equal(log.match(/deploying old/g).length, 2);
});

test("never touches a project other than its own", () => {
  fs.writeFileSync(at("own-project"), "cvkeeper-staging\n");
  const log = deploy("new healthy", "newer healthy");

  assert.deepEqual(containers(), ["sha-old"]);
  assert.deepEqual(reports(), []);
  assert.equal(log.match(/not deploying: .env gives the project 'test'/g).length, 1);
});

test("reports the pinned commit on a rollback", () => {
  envFile("GITHUB_DEPLOY_TOKEN=secret\nIMAGE_TAG=sha-older");
  deploy("new healthy");

  assert.deepEqual(containers(), ["sha-older"]);
  assert.deepEqual(reports(), ["create older", "in_progress", "success"]);
});

test("deploys without a token and calls nobody", () => {
  envFile("GITHUB_DEPLOY_TOKEN=");
  deploy("new healthy");

  assert.deepEqual(containers(), ["sha-new"]);
  assert.deepEqual(reports(), []);
});

test("deploys when GitHub does not answer", () => {
  fs.writeFileSync(at("github-down"), "");
  const log = deploy("new healthy");

  assert.deepEqual(containers(), ["sha-new"]);
  assert.match(log, /could not report the deploy to GitHub/);
  assert.match(log, /up to date/);
  assert.doesNotMatch(log, /secret/);
});

const NEEDS_KEYS = `
      - URL=postgresql://\${DB_USER:?DB_USER is required}:\${DB_PASS:?DB_PASS is required}@db
      - KEY=\${S3_KEY:?S3_KEY is required, see deploy/README.md}
      - DSN=\${OPTIONAL_DSN:-}
      - PORT=\${OPTIONAL_PORT:-465}
`;

test("does not deploy a commit whose variables are missing, and names all of them once", () => {
  composeFile(NEEDS_KEYS);
  envFile("GITHUB_DEPLOY_TOKEN=secret\nDB_USER=admin\nDB_PASS=");
  const log = deploy("new healthy", "new healthy");

  assert.deepEqual(containers(), ["sha-old"]);
  assert.equal(fs.readFileSync(at("head"), "utf8"), "old\n");
  assert.deepEqual(reports(), ["create new", "failure: deploy/.env lacks: DB_PASS S3_KEY"]);
  assert.equal(log.match(/lacks: DB_PASS S3_KEY/g).length, 1);
  assert.doesNotMatch(log, /admin/);
});

test("deploys once the variables are there, and names the optional ones that are not", () => {
  composeFile(NEEDS_KEYS);
  envFile("GITHUB_DEPLOY_TOKEN=secret\nDB_USER=admin\nDB_PASS=x\nS3_KEY=y");
  const log = deploy("new healthy");

  assert.deepEqual(containers(), ["sha-new"]);
  assert.match(log, /optional variables that deploy\/\.env does not name: OPTIONAL_DSN\n/);
  assert.deepEqual(reports(), ["create new", "in_progress", "success"]);
});

test("takes an empty optional variable for one that is meant to be off", () => {
  composeFile(NEEDS_KEYS);
  envFile("DB_USER=admin\nDB_PASS=x\nS3_KEY=y\nOPTIONAL_DSN=");

  assert.doesNotMatch(deploy("new healthy"), /does not name/);
});

test("stays on the old commit when the compose file of the new one is not valid", () => {
  fs.writeFileSync(at("invalid-compose"), "");
  const log = deploy("new healthy");

  assert.deepEqual(containers(), ["sha-old"]);
  assert.match(log, /waiting for the images of new: \(its compose file is not valid\)/);
});
