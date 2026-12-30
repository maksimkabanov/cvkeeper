import { type ListSectionId, SECTION_IDS } from "../../profile-data/components/sections/definitions";
import { cleanResume } from "../../profile-data/model/document";
import { linkProjects } from "../../profile-data/model/employer-projects";
import { withoutBlankEntries } from "../../profile-data/model/entries";
import type { JsonResume } from "../../profile-data/model/types";

export type ExperienceSection = Exclude<ListSectionId, "skills">;

/** What a history has of a resume: not whose it is, nor the skills, which have a list of their own. The api refuses both. */
export const EXPERIENCE_SECTIONS = SECTION_IDS.filter((id): id is ExperienceSection => id !== "basics" && id !== "skills");

/** The experience a resume tells of. */
export function experienceOf(content: JsonResume): JsonResume {
  const kept = Object.fromEntries(EXPERIENCE_SECTIONS.map((section) => [section, content[section]]));
  return withoutBlankEntries(cleanResume(linkProjects(kept as JsonResume).content));
}
