import type { JsonResume, ProfileData, ProfileDataSummary } from "./types";

/** As many characters of the text as the api puts into a summary. */
const TEXT_LENGTH = 200;

/**
 * The list summary of a whole record the api returned after a change
 * (rename, duplicate), so the list updates without loading again. The api
 * links an uploaded photo to its endpoint; here the record's own data URL,
 * already loaded, does the same.
 */
export function summaryOf(record: ProfileData): ProfileDataSummary {
  const content = (record.content ?? {}) as JsonResume;
  const work = content.work?.[0];
  return {
    id: record.id,
    title: record.title,
    project: record.project,
    isMain: record.isMain,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
    employee: record.employee,
    visibility: record.visibility,
    employeeAccess: record.employeeAccess,
    hasRevision: false,
    isShared: false,
    editsReady: false,
    name: content.basics?.name ?? null,
    label: content.basics?.label ?? null,
    imageUrl: content.basics?.image ?? null,
    // By characters, as the database cuts: half an emoji is not left at the end
    summary: [...(content.basics?.summary ?? "").trim()].slice(0, TEXT_LENGTH).join("") || null,
    workPosition: work?.position ?? null,
    workName: work?.name ?? null,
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
