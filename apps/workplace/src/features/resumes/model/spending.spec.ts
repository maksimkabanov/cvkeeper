import { describe, expect, it, vi } from "vitest";
import type { PrintRequest } from "../api";
import { enoughFor, maySpend } from "./spending";

const request = (templateId: string) => ({ templateId, data: {} }) as PrintRequest;
const KEPT = request("kept");
const NEW = request("new");
const isReady = async (asked: PrintRequest) => asked.templateId === "kept";
const left = (remaining: number) => ({ limit: 20, days: 30, remaining });

describe("maySpend", () => {
  it.each([
    { what: "a new PDF with enough left", asked: NEW, remaining: 3, question: false },
    { what: "a new PDF of the last ones", asked: NEW, remaining: 2, question: true },
    { what: "a kept PDF with one left", asked: KEPT, remaining: 1, question: false },
    { what: "any PDF with none left, which the api decides", asked: NEW, remaining: 0, question: false },
  ])("asks before $what: $question", async ({ asked, remaining, question }) => {
    const agrees = vi.fn(async () => false);
    await expect(maySpend(asked, left(remaining), isReady, agrees)).resolves.toBe(!question);
    expect(agrees).toHaveBeenCalledTimes(question ? 1 : 0);
  });

  it("goes on when the user agrees", async () => {
    await expect(maySpend(NEW, left(1), isReady, async () => true)).resolves.toBe(true);
  });

  it("asks when it cannot learn whether the PDF is kept", async () => {
    const agrees = vi.fn(async () => true);
    await maySpend(KEPT, left(1), () => Promise.reject(new Error()), agrees);
    expect(agrees).toHaveBeenCalled();
  });

  it("does not stand in the way when what is left is not known", async () => {
    await expect(maySpend(NEW, undefined, isReady, async () => false)).resolves.toBe(true);
  });
});

describe("enoughFor", () => {
  const load = (asked: PrintRequest) => async () => ({ fileName: "CV.pdf", request: asked });
  const lost = () => Promise.reject(new Error());

  it.each([
    { what: "four kept and one new with one left", prints: [KEPT, KEPT, NEW, KEPT, KEPT].map(load), remaining: 1, enough: true },
    { what: "only kept with none left", prints: [KEPT, KEPT].map(load), remaining: 0, enough: true },
    { what: "two new with one left", prints: [NEW, KEPT, NEW].map(load), remaining: 1, enough: false },
    { what: "one that is gone with none left", prints: [load(KEPT), lost], remaining: 0, enough: true },
  ])("$what: $enough", async ({ prints, remaining, enough }) => {
    await expect(enoughFor(prints, remaining, isReady)).resolves.toBe(enough);
  });
});
