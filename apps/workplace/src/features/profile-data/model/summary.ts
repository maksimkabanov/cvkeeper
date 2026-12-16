import { linkProjects, sectionItemCount } from "./employer-projects";
import type { JsonResume, ProfileData, ProfileDataSummary } from "./types";

type SectionCounts = ProfileDataSummary["sectionCounts"];

const SECTIONS: (keyof SectionCounts & keyof JsonResume)[] = [
  "skills",
  "work",
  "projects",
  "education",
  "languages",
  "certificates",
  "awards",
  "volunteer",
  "publications",
  "interests",
  "references",
];

/**
 * The list summary of a whole record the api returned after a change
 * (rename, duplicate), so the list updates without loading again. The api
 * links an uploaded photo to its endpoint; here the record's own data URL,
 * already loaded, does the same.
 */
export function summaryOf(record: ProfileData): ProfileDataSummary {
  const content = linkProjects((record.content ?? {}) as JsonResume).content;
  const sectionCounts = Object.fromEntries(
    SECTIONS.map((section) => [section, sectionItemCount(content, section)]),
  ) as SectionCounts;
  return {
    id: record.id,
    title: record.title,
    project: record.project,
    updatedAt: record.updatedAt,
    name: content.basics?.name ?? null,
    label: content.basics?.label ?? null,
    imageUrl: content.basics?.image ?? null,
    sectionCounts,
  } as ProfileDataSummary;
}
