import { ProfileDataService } from "@repo/api-client";
import { statusOf } from "../profile-data/api";
import type { JsonResume } from "../profile-data/model/types";

export type OwnProfile = { id: string; title: string; content: JsonResume };

/** At a time: the pages open meanwhile need answers too. */
const TOGETHER = 5;

/** Every profile of the person with its document, the last changed first. */
export async function loadOwnProfiles(): Promise<OwnProfile[]> {
  // A profile edited meanwhile moves in the list and may come twice
  const ids = new Set<string>();
  let cursor: string | undefined;
  do {
    const page = await ProfileDataService.profileDataControllerFindPage(undefined, cursor);
    for (const { id } of page.items) ids.add(id);
    cursor = page.nextCursor ?? undefined;
  } while (cursor);

  const waiting = [...ids];
  const profiles: OwnProfile[] = [];
  while (waiting.length > 0) {
    const loaded = await Promise.all(waiting.splice(0, TOGETHER).map(loadOne));
    profiles.push(...loaded.filter((profile) => profile !== undefined));
  }
  return profiles;
}

async function loadOne(id: string): Promise<OwnProfile | undefined> {
  try {
    const { title, content } = await ProfileDataService.profileDataControllerFindOne(id);
    return { id, title, content: content as JsonResume };
  } catch (error) {
    // Deleted since the list was read
    if (statusOf(error) === 404) return undefined;
    throw error;
  }
}
