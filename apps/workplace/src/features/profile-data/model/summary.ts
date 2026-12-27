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

/** As many characters of the text as the api puts into a summary. */
const TEXT_LENGTH = 200;

/**
 * The list summary of a whole record the api returned after a change
 * (rename, duplicate), so the list updates without loading again. The api
 * links an uploaded photo to its endpoint; here the record's own data URL,
 * already loaded, does the same. The record has only the id of its employee, so
 * the name comes from the known `employees` of the company.
 */
export function summaryOf(
  record: ProfileData,
  employees: { id: string; fullName: string }[] = [],
): ProfileDataSummary {
  const employee = employees.find(({ id }) => id === record.employeeId);
  const content = linkProjects((record.content ?? {}) as JsonResume).content;
  const sectionCounts = Object.fromEntries(
    SECTIONS.map((section) => [section, sectionItemCount(content, section)]),
  ) as SectionCounts;
  const work = content.work?.[0];
  return {
    id: record.id,
    title: record.title,
    project: record.project,
    isMain: record.isMain,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
    employee: employee ? { id: employee.id, fullName: employee.fullName } : null,
    visibility: record.visibility,
    employeeAccess: record.employeeAccess,
    hasRevision: false,
    name: content.basics?.name ?? null,
    label: content.basics?.label ?? null,
    imageUrl: content.basics?.image ?? null,
    // By characters, as the database cuts: half an emoji is not left at the end
    summary: [...(content.basics?.summary ?? "").trim()].slice(0, TEXT_LENGTH).join("") || null,
    workPosition: work?.position ?? null,
    workName: work?.name ?? null,
    sectionCounts,
  };
}

/**
 * What tells a profile from the others in a list: the start of its summary,
 * the text people rewrite for a vacancy, or else the first job. Undefined when
 * it has neither.
 */
export function profileTeaser(
  profile: Pick<ProfileDataSummary, "summary" | "workPosition" | "workName">,
): string | undefined {
  return (
    profile.summary || [profile.workPosition, profile.workName].filter(Boolean).join(", ") || undefined
  );
}
