import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test } from "node:test";

// `prisma generate` runs in checkouts without an `.env`, so loading the config must not ask for a database.
for (const app of ["api", "auth"]) {
  test(`the Prisma config of ${app} loads without DATABASE_URL`, () => {
    const env = { ...process.env };
    delete env.DATABASE_URL;
    const run = spawnSync("pnpm", ["exec", "prisma", "validate"], {
      cwd: fileURLToPath(new URL(`../apps/${app}`, import.meta.url)),
      env,
      encoding: "utf8",
    });
    assert.equal(run.status, 0, run.stdout + run.stderr);
  });
}
