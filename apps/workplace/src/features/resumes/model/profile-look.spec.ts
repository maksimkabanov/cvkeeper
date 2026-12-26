import { describe, expect, it } from "vitest";
import { lookKey, lookOfProfile } from "./profile-look";

describe("the look of a profile", () => {
  it("is none until one is saved, and then only what the renderer takes", () => {
    expect(lookOfProfile({ look: null })).toBeUndefined();
    expect(
      lookOfProfile({ look: { templateId: "modern", settings: { font: "comic" as "arial", showPhoto: true } } }),
    ).toEqual({ templateId: "modern", settings: { showPhoto: true } });
  });

  it("is the same whatever the order of its settings, and with one that is not set", () => {
    const look = { templateId: "modern", settings: { font: "inter", showPhoto: true } } as const;
    expect(lookKey({ settings: { showPhoto: true, sectionOrder: undefined, font: "inter" }, templateId: "modern" })).toBe(
      lookKey(look),
    );
  });

  it.each([
    ["the template", { templateId: "simple", settings: { font: "inter" } }],
    ["a setting", { templateId: "modern", settings: { font: "roboto" } }],
    ["no look", undefined],
  ] as const)("differs with %s", (_, other) => {
    expect(lookKey(other)).not.toBe(lookKey({ templateId: "modern", settings: { font: "inter" } }));
  });
});
