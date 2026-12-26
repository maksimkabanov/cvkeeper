import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it } from "vitest";
import { uniqueNames, zip } from "./zip";

it("makes an archive other programs unpack", async () => {
  const folder = mkdtempSync(join(tmpdir(), "zip-"));
  try {
    const text = (value: string) => new TextEncoder().encode(value);
    const blob = zip([
      { name: "Юрий - Lead.pdf", data: text("first") },
      { name: "Ann.pdf", data: text("second, longer") },
      { name: "Ann.pdf", data: new Uint8Array() },
    ]);
    const path = join(folder, "all.zip");
    writeFileSync(path, new Uint8Array(await blob.arrayBuffer()));

    // Checks the sums too
    execFileSync("python3", ["-m", "zipfile", "-e", path, folder]);

    const read = (name: string) => readFileSync(join(folder, name), "utf8");
    expect(["Юрий - Lead.pdf", "Ann.pdf", "Ann (2).pdf"].map(read)).toEqual(["first", "second, longer", ""]);
  } finally {
    rmSync(folder, { recursive: true });
  }
});

it("gives every file a name of its own", () => {
  expect(uniqueNames(["a.pdf", "A.pdf", "a (2).pdf", "b"])).toEqual(["a.pdf", "A (2).pdf", "a (2) (2).pdf", "b"]);
});
