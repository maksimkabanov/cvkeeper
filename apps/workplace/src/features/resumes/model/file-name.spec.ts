import { describe, expect, it } from "vitest";
import { pdfFileName } from "./file-name";

describe("pdfFileName", () => {
  it("names the file after the resume", () => {
    expect(pdfFileName("Frontend — Acme")).toBe("Frontend — Acme.pdf");
    expect(pdfFileName("Резюме 2026")).toBe("Резюме 2026.pdf");
  });

  it("drops characters a file name cannot hold", () => {
    expect(pdfFileName(' CV: a/b\\c "d" ')).toBe("CV a b c d.pdf");
  });

  it("falls back to resume and caps the length", () => {
    expect(pdfFileName("   ")).toBe("resume.pdf");
    expect(pdfFileName("x".repeat(300))).toBe(`${"x".repeat(100)}.pdf`);
  });
});
