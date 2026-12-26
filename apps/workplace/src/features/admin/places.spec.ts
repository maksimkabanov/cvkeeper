import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { placeOf, rememberPlace } from "./places";

describe("places of the admin switch", () => {
  beforeEach(() => {
    const kept = new Map<string, string>();
    vi.stubGlobal("sessionStorage", {
      getItem: (key: string) => kept.get(key) ?? null,
      setItem: (key: string, value: string) => kept.set(key, value),
    });
  });
  afterEach(() => vi.unstubAllGlobals());

  it("leads back to the page left on either side", () => {
    rememberPlace("user", "1", "/profiles/7?view=page");
    rememberPlace("admin", "1", "/admin/feedback");
    expect(placeOf("user", "1")).toBe("/profiles/7?view=page");
    expect(placeOf("admin", "1")).toBe("/admin/feedback");
  });

  it("does not lead to a page of another account of the same tab", () => {
    rememberPlace("user", "1", "/profiles/7");
    expect(placeOf("user", "2")).toBe("/profiles");
  });

  it("starts with the first pages when the browser stores nothing", () => {
    const refuse = () => {
      throw new Error("denied");
    };
    vi.stubGlobal("sessionStorage", { getItem: refuse, setItem: refuse });
    rememberPlace("user", "1", "/profiles/7");
    expect([placeOf("user", "1"), placeOf("admin", "1")]).toEqual(["/profiles", "/admin"]);
  });
});
