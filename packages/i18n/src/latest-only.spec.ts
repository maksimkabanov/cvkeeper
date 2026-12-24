import { describe, expect, it } from "vitest";
import { latestOnly } from "./latest-only";

describe("latestOnly", () => {
  it("drops an earlier answer or failure that comes after a later call", async () => {
    const waiting = new Map<string, { resolve: (value: string) => void; reject: (error: Error) => void }>();
    const load = latestOnly(
      (key: string) => new Promise<string>((resolve, reject) => waiting.set(key, { resolve, reject })),
    );

    const slow = load("slow");
    const failed = load("failed");
    const last = load("last");
    waiting.get("last")!.resolve("texts");
    waiting.get("slow")!.resolve("old texts");
    waiting.get("failed")!.reject(new Error("offline"));

    expect(await Promise.all([slow, failed, last])).toEqual([undefined, undefined, "texts"]);
  });

  it("fails when the last call does, and loads again when asked again", async () => {
    let online = false;
    const load = latestOnly((key: string) =>
      online ? Promise.resolve(key) : Promise.reject(new Error("offline")),
    );
    await expect(load("ru")).rejects.toThrow("offline");
    online = true;
    expect(await load("ru")).toBe("ru");
  });
});
