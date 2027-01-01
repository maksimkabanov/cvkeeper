import { describe, expect, it } from "vitest";
import { routeOf } from "./route-of";

describe("routeOf", () => {
  it.each([
    ["/workplace/profiles", "/profiles"],
    [
      "/ru/workplace/profiles/0f8a6c2e-1b2c-4d5e-9f00-123456789abc",
      "/profiles/:id",
    ],
    ["/workplace/profiles/replace", "/profiles/replace"],
    ["/workplace", "/"],
  ])("turns %s into %s", (pathname, route) => {
    expect(routeOf(pathname)).toBe(route);
  });
});
