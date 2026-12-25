import { ProfileDataService, RevisionsService } from "@repo/api-client";
import type { JsonResume, ProfileData } from "../profile-data/model/types";

export type OwnRevision = NonNullable<
  Awaited<ReturnType<typeof RevisionsService.revisionsControllerFind>>["revision"]
>;

/**
 * What an employee edits: the profile with their own text in it while the company has not decided on it. `updatedAt` is
 * then the version of that text, as the api expects with the next one.
 */
export type WorkingCopy = { record: ProfileData; revision: OwnRevision | null };

/** The profile as the employee goes on with it. */
export function workingCopy(record: ProfileData, revision: OwnRevision | null): WorkingCopy {
  return revision?.status === "PENDING" && revision.content
    ? { record: { ...record, content: revision.content, updatedAt: revision.updatedAt }, revision }
    : { record, revision };
}

export async function loadWorkingCopy(id: string): Promise<WorkingCopy> {
  const [record, { revision }] = await Promise.all([
    ProfileDataService.profileDataControllerFindOne(id),
    RevisionsService.revisionsControllerFind(id),
  ]);
  return workingCopy(record, revision);
}

/** Sends the text to the company; the profile itself stays as it is. */
export async function propose(record: ProfileData, content: JsonResume, updatedAt: string): Promise<WorkingCopy> {
  const { revision } = await RevisionsService.revisionsControllerPropose(record.id, { content, updatedAt });
  return workingCopy(record, revision);
}
