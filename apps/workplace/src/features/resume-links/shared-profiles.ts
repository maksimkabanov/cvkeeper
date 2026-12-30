import { ResumeLinksService } from "@repo/api-client";

/** A profile that has links, and what their readers would see of a change. */
export type SharedProfile = Awaited<ReturnType<typeof ResumeLinksService.resumeLinksControllerOfProfiles>>["profiles"][number];

/** A change that asks for the links first must not hang on them. */
export const ANSWER_TIMEOUT_MS = 3_000;

/**
 * Which of the profiles have links now, also those made on another device. Never rejects and does not wait long:
 * `undefined` when there is no answer. Then readers may see the change, so ask the user with the texts of `share.unknown`.
 */
export async function sharedProfiles(profileIds: string[]): Promise<SharedProfile[] | undefined> {
  if (profileIds.length === 0) return [];
  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<undefined>((resolve) => {
    timer = setTimeout(() => resolve(undefined), ANSWER_TIMEOUT_MS);
  });
  const answer = ResumeLinksService.resumeLinksControllerOfProfiles({ profileIds }).then(
    ({ profiles }) => profiles,
    () => undefined,
  );
  return Promise.race([answer, late]).finally(() => clearTimeout(timer));
}
