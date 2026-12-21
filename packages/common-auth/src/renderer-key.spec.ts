import { describe, expect, it } from "vitest";
import { getRendererKey } from "./keys";

describe("getRendererKey", () => {
  const production = (key?: string) =>
    getRendererKey({ NODE_ENV: "production", RENDERER_KEY: key });

  it("needs a long key in production", () => {
    expect(() => production()).toThrow("RENDERER_KEY");
    expect(() => production("short")).toThrow("RENDERER_KEY");
    expect(production(` ${"k".repeat(32)} `)).toBe("k".repeat(32));
  });

  it("has a default elsewhere", () => {
    expect(getRendererKey({})).toBe(getRendererKey({ NODE_ENV: "test" }));
  });
});
