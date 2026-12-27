// Runs offsite.sh with stand-ins for rclone, age and curl, so the tests need neither Docker nor a network.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, test } from "node:test";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";

const script = fileURLToPath(new URL("./offsite.sh", import.meta.url));
const DUMP = "SELECT 1;\n--\n-- PostgreSQL database dump complete\n--\n";

// The "bucket" is a folder; FAIL names the command that fails.
const STAND_INS = {
  rclone: `[ "$FAIL" = "rclone $1" ] && exit 1
case "$1" in
  lsf) for last; do :; done
    dir="$BUCKET/\${last#offsite:test}"; [ -d "$dir" ] || exit 0
    cd "$dir" && find . -type f | sed 's|^[.]/||' ;;
  copyto) to="$BUCKET/\${3#offsite:test/}"; [ -e "$to" ] && exit 9
    mkdir -p "$(dirname "$to")" && cp "$2" "$to" ;;
  cat) cat "$BUCKET/\${2#offsite:test/}" ;;
esac`,
  age: `[ "$FAIL" = age ] && exit 1
[ "$1 $2 $3 $4" = "--encrypt --recipient age1test --output" ] || exit 8
{ echo encrypted; cat "$6"; } > "$5"`,
  curl: `for last; do :; done; echo "$last" >> "$PINGS"; [ "$FAIL" != curl ]`,
};

let root;
let env;
const at = (...parts) => path.join(root, ...parts);

beforeEach(() => {
  root = fs.mkdtempSync(path.join(os.tmpdir(), "offsite-"));
  for (const dir of ["bin", "bucket", "daily", "tmp"]) fs.mkdirSync(at(dir));
  for (const [name, body] of Object.entries(STAND_INS)) {
    fs.writeFileSync(at("bin", name), `#!/bin/sh\n${body}\n`, { mode: 0o755 });
  }
  env = {
    // Not only the one there is: each database is stored on its own
    OFFSITE_DATABASES: "cvkeeper_api another",
    PATH: `${at("bin")}:${process.env.PATH}`,
    TMPDIR: at("tmp"),
    BUCKET: at("bucket"),
    PINGS: at("pings"),
    FAIL: "",
    OFFSITE_DUMPS: at("daily"),
    OFFSITE_S3_ENDPOINT: "https://s3.test",
    OFFSITE_S3_BUCKET: "test",
    OFFSITE_S3_ACCESS_KEY_ID: "id",
    OFFSITE_S3_SECRET_ACCESS_KEY: "secret",
    OFFSITE_AGE_RECIPIENT: "age1test",
    OFFSITE_PING_URL: "https://monitor.test/ping",
  };
});

afterEach(() => fs.rmSync(root, { recursive: true, force: true }));

function dump(database, day, { hoursOld = 1, content = gzipSync(DUMP) } = {}) {
  const file = at("daily", `${database}-${day}.sql.gz`);
  fs.writeFileSync(file, content);
  const time = Date.now() / 1000 - hoursOld * 3600;
  fs.utimesSync(file, time, time);
}

const offsite = (...args) =>
  spawnSync("sh", [script, ...args], { env, encoding: "utf8" });
const bucket = () =>
  fs
    .readdirSync(at("bucket"), { recursive: true })
    .filter((name) => name.endsWith(".age"))
    .sort();
const pings = () =>
  fs.existsSync(at("pings"))
    ? fs.readFileSync(at("pings"), "utf8").trim().split("\n")
    : [];

const bothDumps = (day, options) => {
  dump("cvkeeper_api", day, options);
  dump("another", day, options);
};

test("stores the newest dumps encrypted, daily and monthly, and reports", () => {
  bothDumps("20261215", { hoursOld: 25 });
  bothDumps("20261216");
  fs.symlinkSync("cvkeeper_api-20261216.sql.gz", at("daily", "cvkeeper_api-latest.sql.gz"));

  const { status, stderr } = offsite("once");

  assert.equal(status, 0, stderr);
  assert.deepEqual(bucket(), [
    "daily/another-20261216.sql.gz.age",
    "daily/cvkeeper_api-20261216.sql.gz.age",
    "monthly/another-202612.sql.gz.age",
    "monthly/cvkeeper_api-202612.sql.gz.age",
  ]);
  const copy = fs.readFileSync(at("bucket", bucket()[0]));
  assert.equal(copy.subarray(0, 10).toString(), "encrypted\n");
  assert.deepEqual(pings(), ["https://monitor.test/ping"]);
  assert.deepEqual(fs.readdirSync(at("tmp")), []);
});

test("never overwrites a copy and keeps the first one of a month", () => {
  bothDumps("20261215");
  assert.equal(offsite("once").status, 0);
  const monthly = fs.readFileSync(at("bucket/monthly/cvkeeper_api-202612.sql.gz.age"));

  // The stand-in refuses to overwrite, as a locked bucket does
  assert.equal(offsite("once").status, 0);
  bothDumps("20261216", { content: gzipSync(`-- newer\n${DUMP}`) });
  assert.equal(offsite("once").status, 0);

  assert.equal(bucket().length, 6);
  assert.deepEqual(
    fs.readFileSync(at("bucket/monthly/cvkeeper_api-202612.sql.gz.age")),
    monthly,
  );
  assert.equal(pings().length, 3);
});

test("does not report when a dump is old, damaged or cut off, but stores the other", () => {
  dump("another", "20261216");
  const cases = [
    { hoursOld: 27 },
    { content: gzipSync(DUMP).subarray(0, 20) },
    { content: gzipSync("SELECT 1;\n") },
  ];
  for (const options of cases) {
    dump("cvkeeper_api", "20261216", options);
    assert.equal(offsite("once").status, 1);
  }
  assert.deepEqual(bucket(), [
    "daily/another-20261216.sql.gz.age",
    "monthly/another-202612.sql.gz.age",
  ]);
  assert.deepEqual(pings(), []);
});

test("does not report when the storage or the encryption fails", () => {
  bothDumps("20261216");
  for (const fail of ["rclone lsf", "rclone copyto", "age"]) {
    env.FAIL = fail;
    assert.equal(offsite("once").status, 1, fail);
  }
  assert.deepEqual(bucket(), []);
  assert.deepEqual(pings(), []);
  assert.deepEqual(fs.readdirSync(at("tmp")), []);
});

test("an unreachable monitor does not fail the round", () => {
  bothDumps("20261216");
  env.FAIL = "curl";
  assert.equal(offsite("once").status, 0);
});

test("names the missing settings and touches nothing", () => {
  bothDumps("20261216");
  env.OFFSITE_S3_BUCKET = "";
  delete env.OFFSITE_AGE_RECIPIENT;
  const { status, stderr } = offsite("once");
  assert.equal(status, 1);
  assert.match(stderr, /missing: OFFSITE_S3_BUCKET OFFSITE_AGE_RECIPIENT/);
  assert.deepEqual(bucket(), []);
  assert.deepEqual(pings(), []);
});

test("finds the newest copy of a database and hands it out", () => {
  bothDumps("20261215");
  offsite("once");
  bothDumps("20261216");
  offsite("once");

  const { stdout } = offsite("latest", "cvkeeper_api");
  assert.equal(stdout, "daily/cvkeeper_api-20261216.sql.gz.age\n");
  assert.match(offsite("cat", stdout.trim()).stdout, /^encrypted\n/);
});
