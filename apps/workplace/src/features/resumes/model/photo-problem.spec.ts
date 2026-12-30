import { describe, expect, it } from "vitest";
import { photoProblem } from "./photo-problem";
import type { CatalogTemplate } from "./settings";

const templates = [
  { id: "classic", settings: { showPhoto: true } },
  { id: "timeline", settings: { showPhoto: false } },
  { id: "simple", settings: {} },
] as unknown as CatalogTemplate[];

const UPLOADED = "data:image/jpeg;base64,AA";
const LINK = "https://example.com/photo.jpg";

describe("photoProblem", () => {
  it.each([
    ["a template that shows it", "classic", {}, UPLOADED, undefined],
    ["a template without a place for it", "simple", {}, UPLOADED, "look"],
    ["a setting left from another template", "simple", { showPhoto: true }, UPLOADED, "look"],
    ["a template that leaves it out by default", "timeline", {}, UPLOADED, "look"],
    ["the photo turned on", "timeline", { showPhoto: true }, UPLOADED, undefined],
    ["the photo turned off", "classic", { showPhoto: false }, UPLOADED, "look"],
    ["a photo on another site", "classic", {}, LINK, "link"],
    ["a photo on another site that the look leaves out", "simple", {}, LINK, "look"],
    ["no photo at all", "simple", {}, undefined, undefined],
  ])("tells of %s", (_what, templateId, settings, image, problem) => {
    expect(photoProblem(templates, { templateId, settings }, image)).toBe(problem);
  });
});
