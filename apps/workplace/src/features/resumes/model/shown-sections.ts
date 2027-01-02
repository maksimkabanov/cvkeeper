import { hasSection } from "../../profile-data/model/entries";
import type { JsonResume } from "../../profile-data/model/types";
import type { ResumeSection } from "./settings";

/** The sections a resume has, in the order they are shown. */
export const shownSections = (
  order: readonly ResumeSection[],
  content: JsonResume,
): ResumeSection[] =>
  order.filter((section) =>
    section === "summary" ? Boolean(content.basics?.summary?.trim()) : hasSection(content, section),
  );
