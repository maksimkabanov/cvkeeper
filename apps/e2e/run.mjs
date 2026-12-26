#!/usr/bin/env node
// Runs the browser tests against the whole stack in Docker, built from this checkout:
//
//   pnpm test:browser                 build, test, remove the stack
//   pnpm test:browser --keep          leave the stack running (http://localhost:18080, mail at :18025)
//   pnpm test:browser --grep password other arguments go to Playwright
//
// The stack is a compose project of its own with a new database and throwaway keys. The root .env is never read, so no
// real mail server or API key can get into it.
import { execFileSync, spawn, spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "../..");
const SITE = "http://localhost:18080";
const START_TIMEOUT_MS = 120_000;
/** Held for the length of a run: a second run would remove the stack of the first. The system frees it when we end. */
const LOCK_PORT = 18079;
/** What docker compose needs from the environment; everything else could override the generated file. */
const PASSED_ON = /^(PATH|HOME|USER|TMPDIR|DOCKER_.*|COMPOSE_BAKE|BUILDKIT_.*|BUILDX_.*|XDG_.*|SSH_AUTH_SOCK|CI)$/;

const args = process.argv.slice(2).filter((arg) => arg !== "--");
const keep = args.includes("--keep");
const playwrightArgs = args.filter((arg) => arg !== "--keep");

const env = Object.fromEntries(Object.entries(process.env).filter(([name]) => PASSED_ON.test(name)));
const files = [path.join(root, "docker-compose.yml"), path.join(here, "compose.yml")];

let interrupted = false;
let running;
// Ctrl+C reaches the child by itself, `kill` does not. We go on to the clean-up either way.
for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => {
    interrupted = true;
    if (signal === "SIGTERM") running?.kill(signal);
  });
}

function run(command, commandArgs, options) {
  return new Promise((resolve) => {
    running = spawn(command, commandArgs, { stdio: "inherit", ...options });
    running.on("error", (error) => {
      console.error(error.message);
      resolve(1);
    });
    running.on("exit", (code) => resolve(code ?? 1));
  });
}

function takeLock() {
  return new Promise((resolve) => {
    const lock = createServer();
    lock.on("error", () => resolve(undefined));
    lock.listen(LOCK_PORT, "127.0.0.1", () => resolve(lock));
  });
}

const lock = await takeLock();
if (!lock) {
  console.error(`Another run of the browser tests is going on (port ${LOCK_PORT} is taken). Wait for it to end.`);
  process.exit(1);
}

const folder = mkdtempSync(path.join(tmpdir(), "cvkeeper-e2e-"));
const envFile = path.join(folder, "stack.env");
const keys = execFileSync(process.execPath, [path.join(root, "scripts/generate-jwt-keys.mjs")], { encoding: "utf8" });
const passwords = ["POSTGRES_USER", "POSTGRES_PASSWORD", "API_DB_PASSWORD", "AUTH_DB_PASSWORD"].map((name) => `${name}=e2e\n`);
writeFileSync(envFile, `${keys}\n${passwords.join("")}`, { mode: 0o600 });

const composeOptions = ["compose", "-p", "cvkeeper-e2e", "--env-file", envFile, ...files.flatMap((file) => ["-f", file])];

function compose(...command) {
  return run("docker", [...composeOptions, ...command], { cwd: root, env });
}

/** Whether Postgres keeps api and auth out of each other's database (db-roles.sql). */
function databasesAreApart() {
  return [["cvkeeper_api", "cvkeeper_auth"], ["cvkeeper_auth", "cvkeeper_api"]].every(([role, database]) => {
    const command = ["exec", "-T", "postgres", "psql", "-h", "127.0.0.1", "-U", role, "-d", database, "-c", "SELECT 1"];
    const { stderr } = spawnSync("docker", [...composeOptions, ...command], { cwd: root, env, encoding: "utf8" });
    if (stderr?.includes("permission denied for database")) return true;
    console.error(`${role} is not kept out of ${database}: ${stderr}`);
    return false;
  });
}

async function waitForSite() {
  const addresses = ["/", "/workplace/", "/api/health", "/api/auth/health", "/api/render/health"];
  const deadline = Date.now() + START_TIMEOUT_MS;
  for (const address of addresses) {
    for (;;) {
      if (interrupted) return false;
      const answer = await fetch(SITE + address).catch(() => undefined);
      if (answer?.ok) break;
      if (Date.now() > deadline) {
        console.error(`${address} does not answer (${answer?.status ?? "no connection"})`);
        return false;
      }
      await new Promise((resolve) => setTimeout(resolve, 1000));
    }
  }
  return true;
}

let status = 1;
try {
  // A stack left by --keep has other keys and data
  await compose("down", "-v", "--remove-orphans");
  if (!interrupted && (await compose("up", "-d", "--build")) === 0 && (await waitForSite()) && databasesAreApart()) {
    status = await run("pnpm", ["exec", "playwright", "test", ...playwrightArgs], { cwd: here });
  }
  if (status !== 0 && !interrupted) await compose("logs", "--tail", "60", "auth", "api", "renderer", "gateway");
} finally {
  if (!keep || interrupted) await compose("down", "-v", "--remove-orphans");
  rmSync(folder, { recursive: true, force: true });
  lock.close();
}
process.exitCode = interrupted ? 130 : status;
