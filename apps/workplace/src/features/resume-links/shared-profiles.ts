import { ResumeLinksService } from "@repo/api-client";
import { onSessionLost } from "@repo/api-client/refresh-on-unauthorized";

/** A profile that has links, and what their readers would see of a change. */
export type SharedProfile = Awaited<ReturnType<typeof ResumeLinksService.resumeLinksControllerOfProfiles>>["profiles"][number];

/** A change that asks for the links first must not hang on them. */
export const ANSWER_TIMEOUT_MS = 3_000;

/**
 * Which of the profiles have links now, also those made on another device. Never rejects and does not wait long:
 * `undefined` when there is no answer. Then readers may see the change, so ask the user with the texts of `share.unknown`.
 * "signedOut" when the session has ended: the change would be refused too and the sign-in is on the screen, so stop there
 * without a question over it.
 */
export async function sharedProfiles(profileIds: string[]): Promise<SharedProfile[] | "signedOut" | undefined> {
  if (profileIds.length === 0) return [];
  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<undefined>((resolve) => {
    timer = setTimeout(() => resolve(undefined), ANSWER_TIMEOUT_MS);
  });
  let lost = false;
  const stopListening = onSessionLost(() => {
    lost = true;
  });
  const answer = ResumeLinksService.resumeLinksControllerOfProfiles({ profileIds }).then(
    ({ profiles }) => profiles,
    () => (lost ? "signedOut" : undefined),
  );
  return Promise.race([answer, late]).finally(() => {
    clearTimeout(timer);
    stopListening();
  });
}
