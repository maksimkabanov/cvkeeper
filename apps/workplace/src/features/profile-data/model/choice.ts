import { groupKeyOf, type ProfileGroup } from "./arrange";
import type { ProfileDataSummary } from "./types";

/** What is done with several profiles that are chosen in the list first, and the page where it goes on. */
export const CHOICE_PAGES = { replace: "/profiles/replace" } as const;
export type ChoiceAction = keyof typeof CHOICE_PAGES;

const PARAMETER = "choose";

/** The list where the profiles for an action are chosen. */
export const choicePath = (action: ChoiceAction) => `/profiles?${new URLSearchParams({ [PARAMETER]: action })}`;

export function choiceActionOf(search: URLSearchParams): ChoiceAction | undefined {
  const asked = search.get(PARAMETER);
  return (Object.keys(CHOICE_PAGES) as ChoiceAction[]).find((action) => action === asked);
}

/** The address with the choice for an action, or without one; the rest of it stays. */
export function withChoice(search: URLSearchParams, action: ChoiceAction | undefined): URLSearchParams {
  const next = new URLSearchParams(search);
  if (action) next.set(PARAMETER, action);
  else next.delete(PARAMETER);
  return next;
}

/** The ids of the chosen profiles, as the state of the address of the next page keeps them over a reload. */
export const choiceState = (chosen: Iterable<string>) => ({ profileIds: [...chosen] });

export function chosenOf(state: unknown): string[] {
  const { profileIds } = (typeof state === "object" && state !== null ? state : {}) as { profileIds?: unknown };
  return Array.isArray(profileIds) ? profileIds.filter((id) => typeof id === "string") : [];
}

/** Chooses the given profiles too, or leaves them out. */
export function withProfiles(chosen: ReadonlySet<string>, ids: string[], on: boolean): ReadonlySet<string> {
  const next = new Set(chosen);
  for (const id of ids) {
    if (on) next.add(id);
    else next.delete(id);
  }
  return next;
}

/** How the box over several profiles looks. Not ticked while some of them are not loaded: they are not chosen. */
export function boxOf(chosen: ReadonlySet<string>, profiles: ProfileDataSummary[], complete: boolean) {
  const count = profiles.filter(({ id }) => chosen.has(id)).length;
  const checked = complete && count > 0 && count === profiles.length;
  return { checked, indeterminate: count > 0 && !checked };
}

/** Whether arranged profiles have the whole group: another one comes after it. */
export function hasWholeGroup(profiles: ProfileDataSummary[], group: ProfileGroup, key: string): boolean {
  const last = profiles[profiles.length - 1];
  return last !== undefined && groupKeyOf(last, group) !== key;
}
