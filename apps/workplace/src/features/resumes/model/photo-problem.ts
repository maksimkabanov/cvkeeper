import { resolveChoice, type PrintChoice } from "./print-choice";
import type { CatalogTemplate } from "./settings";

/**
 * Why a PDF and the readers of a link get no photo though the profile has one: the `look` shows none, or it is a `link`
 * to another site, which the renderer leaves out of both. Undefined when they get it, and when there is no photo.
 */
export function photoProblem(
  templates: CatalogTemplate[],
  look: PrintChoice,
  image: string | undefined,
): "look" | "link" | undefined {
  if (!image) return undefined;
  // The language changes nothing about the photo
  if (!resolveChoice(templates, look, "en")?.shown.showPhoto) return "look";
  return /^https?:/i.test(image) ? "link" : undefined;
}
