import { describe, expect, it } from "vitest";
import { anonymousPdfName, pdfFileName, profilePdfName } from "./file-name";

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

  it("does not cut an emoji in half", () => {
    expect(pdfFileName(`${"x".repeat(99)}😀`)).toBe(`${"x".repeat(99)}.pdf`);
  });
});

describe("profilePdfName", () => {
  const nameOf = (content: object) => profilePdfName({ title: "New profile", content });

  it("names the file after the person and the role", () => {
    expect(nameOf({ basics: { name: "Jane Doe", label: "Engineer" } })).toBe(
      "Jane Doe - Engineer.pdf",
    );
    expect(nameOf({ basics: { name: "Jane Doe" } })).toBe("Jane Doe.pdf");
  });

  it("does not name the person of an anonymous resume by the title", () => {
    expect(anonymousPdfName({ basics: { name: "J. D.", label: "Engineer" } })).toBe(
      "J. D. - Engineer.pdf",
    );
    expect(anonymousPdfName({ basics: { name: "J. D." } })).toBe("J. D.pdf");
    expect(anonymousPdfName({ basics: { name: "" } })).toBe("resume.pdf");
  });

  it("falls back to the title", () => {
    expect(nameOf({})).toBe("New profile.pdf");
    expect(nameOf({ basics: {} })).toBe("New profile.pdf");
  });
});
