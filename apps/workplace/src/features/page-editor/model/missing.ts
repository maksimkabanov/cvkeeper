import { indexesOf, isBlankEntry, hasSection } from "../../profile-data/model/entries";
import {
  LIST_SECTIONS,
  type ListSectionId,
} from "../../profile-data/components/sections/definitions";
import { cleanResume } from "../../profile-data/model/document";
import type { JsonResume } from "../../profile-data/model/types";

/** Parts of the basics that a resume shows on their own, so a user looks for them among the sections. */
export type BasicsPart = "summary" | "image" | "location" | "profiles";

const BASICS_PARTS: BasicsPart[] = ["summary", "image", "location", "profiles"];

/** What the resume does not have yet. The photo is left out when the page would not show one. */
export function missingParts(
  content: JsonResume,
  showsPhoto: boolean,
): { basics: BasicsPart[]; sections: ListSectionId[] } {
  const basics = cleanResume(content).basics ?? {};
  const profiles = { path: ["basics", "profiles"] };
  const isMissing: Record<BasicsPart, boolean> = {
    summary: basics.summary === undefined,
    image: basics.image === undefined && showsPhoto,
    location: basics.location === undefined,
    profiles: indexesOf(content, profiles).every((index) => isBlankEntry(content, profiles, index)),
  };
  return {
    basics: BASICS_PARTS.filter((part) => isMissing[part]),
    sections: LIST_SECTIONS.map(({ id }) => id).filter((id) => !hasSection(content, id)),
  };
}
