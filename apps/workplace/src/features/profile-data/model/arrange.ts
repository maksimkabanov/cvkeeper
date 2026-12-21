import type { ProfileDataService } from "@repo/api-client";
import type { ProfileDataSummary } from "./types";

type FindPage = Parameters<typeof ProfileDataService.profileDataControllerFindPage>;

/** Orders of the list, named as the api names them. The first is the default. */
export const PROFILE_SORTS = [
  "updated_desc",
  "created_desc",
  "title_asc",
  "title_desc",
] as const satisfies readonly FindPage[3][];
export type ProfileSort = (typeof PROFILE_SORTS)[number];

/** What the list can be grouped by, named as the api names it. */
export const PROFILE_GROUPS = ["project", "label", "name"] as const satisfies readonly FindPage[4][];
export type ProfileGroup = (typeof PROFILE_GROUPS)[number];

/** How the list is arranged: groups first, the sort within each of them. */
export type Arrangement = { sort: ProfileSort; group?: ProfileGroup };

/**
 * Compares as the collation `natural_order` of the api's database does: one
 * order for every language, numbers by value.
 */
const { compare } = new Intl.Collator("en", { numeric: true });

const byId = (a: ProfileDataSummary, b: ProfileDataSummary) =>
  a.id < b.id ? 1 : a.id > b.id ? -1 : 0;

const COMPARE: Record<ProfileSort, (a: ProfileDataSummary, b: ProfileDataSummary) => number> = {
  updated_desc: (a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt),
  created_desc: (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt),
  title_asc: (a, b) => compare(a.title, b.title),
  title_desc: (a, b) => compare(b.title, a.title),
};

/**
 * The key of a profile's group: case and extra spaces do not make another
 * one, and an empty key is the group of the profiles without a value.
 * `groupKeySql` of the api does the same: change both together.
 */
export function groupKeyOf(profile: ProfileDataSummary, group: ProfileGroup): string {
  return (profile[group] ?? "").replace(/\s+/g, " ").trim().toLowerCase();
}

/**
 * The profiles in the order the api gives them for this arrangement, so a
 * part of a list it arranged stays as it came.
 */
export function arrangeProfiles(
  profiles: ProfileDataSummary[],
  { sort, group }: Arrangement,
): ProfileDataSummary[] {
  return [...profiles].sort((a, b) => {
    if (group) {
      const [first, second] = [groupKeyOf(a, group), groupKeyOf(b, group)];
      const groups = Number(first === "") - Number(second === "") || compare(first, second);
      if (groups !== 0) return groups;
    }
    return COMPARE[sort](a, b) || byId(a, b);
  });
}

export type ProfilesOfGroup = {
  key: string;
  /** The value as the first profile has it; empty for those without one. */
  title: string;
  items: ProfileDataSummary[];
  last: boolean;
};

/** Cuts arranged profiles into their groups; into one without a `group`. */
export function groupsOf(
  profiles: ProfileDataSummary[],
  group: ProfileGroup | undefined,
): ProfilesOfGroup[] {
  const groups = new Map<string, ProfileDataSummary[]>();
  for (const profile of profiles) {
    const key = group ? groupKeyOf(profile, group) : "";
    const items = groups.get(key);
    if (items) items.push(profile);
    else groups.set(key, [profile]);
  }
  return [...groups].map(([key, items], index) => ({
    key,
    title: group ? (items[0][group] ?? "").trim() : "",
    items,
    last: index === groups.size - 1,
  }));
}

const STORAGE_KEY = "cvkeeper:profile-arrangement";

/** Reads a stored arrangement; unknown values are left out one by one. */
export function parseArrangement(text: string | null): Arrangement {
  let stored: unknown;
  try {
    stored = JSON.parse(text ?? "null");
  } catch {
    stored = null;
  }
  const own = (typeof stored === "object" && stored !== null ? stored : {}) as Record<
    string,
    unknown
  >;
  const group = PROFILE_GROUPS.find((name) => name === own.group);
  return {
    sort: PROFILE_SORTS.find((name) => name === own.sort) ?? PROFILE_SORTS[0],
    ...(group && { group }),
  };
}

/** The arrangement kept in this browser; the default one without storage. */
export function loadArrangement(): Arrangement {
  try {
    return parseArrangement(window.localStorage.getItem(STORAGE_KEY));
  } catch {
    return parseArrangement(null);
  }
}

export function saveArrangement(arrangement: Arrangement): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(arrangement));
  } catch {
    // Storage is full or blocked: the next visit starts from the default.
  }
}
