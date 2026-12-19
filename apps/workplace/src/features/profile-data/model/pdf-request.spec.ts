import { describe, expect, it } from "vitest";
import { asksForPdfImport, withoutPdfImport } from "./pdf-request";

describe("the site's request to read a PDF", () => {
  it("is found only as import=pdf", () => {
    expect(asksForPdfImport(new URLSearchParams("signup&import=pdf"))).toBe(true);
    expect(asksForPdfImport(new URLSearchParams("import=json"))).toBe(false);
    expect(asksForPdfImport(new URLSearchParams("signup"))).toBe(false);
  });

  it("is removed with nothing else", () => {
    const search = new URLSearchParams("signup&import=pdf&q=1");
    expect(withoutPdfImport(search).toString()).toBe("signup=&q=1");
    expect(search.has("import")).toBe(true);
  });
});
