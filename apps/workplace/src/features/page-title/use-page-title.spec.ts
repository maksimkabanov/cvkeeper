import { describe, expect, it } from "vitest";
import { pageTitle } from "./use-page-title";

describe("pageTitle", () => {
  it("puts the page before the site", () => {
    expect(pageTitle("Templates")).toBe("Templates | cvkeeper");
  });

  it("drops the spaces around a name the user typed", () => {
    expect(pageTitle(" Backend ")).toBe("Backend | cvkeeper");
  });
});
