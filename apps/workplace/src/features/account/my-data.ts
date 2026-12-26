import { ProfileDataService } from "@repo/api-client";
import { statusOf } from "../profile-data/api";
import { cleanResume } from "../profile-data/model/document";

/** The api takes 300 requests a minute from a user, and the pages open meanwhile need some of them. */
const FAST_REQUESTS = 100;
const PAUSE_MS = 400;

const wait = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));

/** Everything the account keeps in its profiles, as one document a program can read. */
export async function collectMyData(account: { name: string; email: string }, now = new Date()) {
  let requests = 0;
  const paced = async <T>(request: () => PromiseLike<T>): Promise<T> => {
    if (requests++ >= FAST_REQUESTS) await wait(PAUSE_MS);
    return request();
  };

  const ids: string[] = [];
  let cursor: string | undefined;
  do {
    const page = await paced(() => ProfileDataService.profileDataControllerFindPage(undefined, cursor));
    ids.push(...page.items.map(({ id }) => id));
    cursor = page.nextCursor ?? undefined;
  } while (cursor);

  const profiles = [];
  // A profile edited meanwhile moves in the list and may come twice
  for (const id of new Set(ids)) {
    try {
      const record = await paced(() => ProfileDataService.profileDataControllerFindOne(id));
      const { title, project, createdAt, updatedAt, content } = record;
      profiles.push({ title, project, createdAt, updatedAt, resume: cleanResume(content) });
    } catch (error) {
      // Deleted since the list was read
      if (statusOf(error) !== 404) throw error;
    }
  }
  return { account: { name: account.name, email: account.email }, exportedAt: now.toISOString(), profiles };
}
