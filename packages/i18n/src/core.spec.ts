import { describe, expect, it } from "vitest";
import { withLocale } from "./core";

describe("withLocale", () => {
  it.each([
    ["/en/faq", "/ru/faq"],
    ["/faq", "/ru/faq"],
    ["/en", "/ru"],
    ["/", "/ru"],
  ])("links from %s to its Russian page %s", (from, to) => {
    expect(withLocale(from, "ru")).toBe(to);
  });
});
