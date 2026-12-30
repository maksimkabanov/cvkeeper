import { hasSection } from "../../profile-data/model/entries";
import type { JsonResume } from "../../profile-data/model/types";
import { moveSection, type ResumeSection } from "./settings";

/** The sections a resume has, in the order they are shown. */
export const shownSections = (
  order: readonly ResumeSection[],
  content: JsonResume,
): ResumeSection[] =>
  order.filter((section) =>
    section === "summary" ? Boolean(content.basics?.summary?.trim()) : hasSection(content, section),
  );

/**
 * The order after a section went `by` places among those the resume has, as `moveSection` gives it.
 * `false` when there is no such place.
 */
export function moveSectionBy(
  order: readonly ResumeSection[],
  content: JsonResume,
  section: ResumeSection,
  by: number,
): ResumeSection[] | undefined | false {
  const shown = shownSections(order, content);
  const place = shown.indexOf(section);
  const target = shown[place + by];
  return place < 0 || target === undefined ? false : moveSection(order, shown, section, target);
}
