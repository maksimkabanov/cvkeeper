import type { StaticImageData } from "next/image";
import type { Locale } from "@repo/i18n";
import { SHOT_COLORS, TEMPLATE_SHOTS } from "../assets/templates";

/** Templates in the order the site shows them. */
export const TEMPLATE_IDS = [
  "classic",
  "highlight",
  "simple",
  "timeline",
  "banner",
] as const;
export type TemplateId = (typeof TEMPLATE_IDS)[number];

export type ShotColor = keyof typeof SHOT_COLORS;
export const COLOR_IDS = Object.keys(SHOT_COLORS) as ShotColor[];
export { SHOT_COLORS };

/** Whether pictures of the template differ by colour: Simple has no colour setting. */
export const hasColors = (template: TemplateId) => template !== "simple";

/** The first page of the sample resume. The colour is ignored by a template without one. */
export function templateShot(
  locale: Locale,
  template: TemplateId,
  color: ShotColor,
): StaticImageData {
  const shots = TEMPLATE_SHOTS[locale];
  return template === "simple" ? shots.simple.plain : shots[template][color];
}
