import { PEOPLE_MAX } from "../../company/offers/offers";
import { FROM_PROFILES_ROUTE } from "../../company/from-profiles/route";
import { TAILOR_MANY_ROUTE } from "../../company/tailoring/route";
import { groupKeyOf, type ProfileGroup } from "./arrange";
import { requestSchema } from "./schema";
import type { ProfileDataSummary } from "./types";

type Choice = {
  /** What the list calls it. */
  title: string;
  /** The page where it goes on; without one, a window over the list (`ChoiceWindow`). */
  page?: string;
  /** How many may be chosen. */
  max?: number;
  /** Only for managers of a company. */
  company?: true;
  /** Only profiles without an employee can be chosen. */
  unassigned?: true;
  /** Also for employees who only read what the company shares with them. */
  readers?: true;
};

/** They are printed one after another, a second or two each, while the page is open. */
const PDFS_MAX = 20;

/** Each becomes a row with fields that the manager looks through. */
const EMPLOYEES_MAX = 200;

/** What is done with several profiles that are chosen in the list first. */
export const CHOICES = {
  replace: { title: "profileReplace.title", page: "/profiles/replace" },
  tailor: {
    title: "company.tailoring.title",
    page: TAILOR_MANY_ROUTE,
    max: requestSchema("CreateTailoringsDto").properties?.profileIds?.maxItems ?? 1,
    company: true,
  },
  pdfs: { title: "profiles.choice.pdfs", max: PDFS_MAX, readers: true },
  look: { title: "profiles.choice.look" },
  sharing: { title: "company.sharing.many", company: true },
  copies: {
    title: "company.copies.title",
    max: requestSchema("DuplicateProfilesDto").properties?.profileIds?.maxItems ?? 1,
    company: true,
  },
  employees: {
    title: "company.fromProfiles.title",
    page: FROM_PROFILES_ROUTE,
    max: EMPLOYEES_MAX,
    company: true,
    unassigned: true,
  },
  offer: { title: "company.search.toOffer", max: PEOPLE_MAX, company: true },
} as const satisfies Record<string, Choice>;
export type ChoiceAction = keyof typeof CHOICES;

export const choiceOf = (action: ChoiceAction): Choice => CHOICES[action];

/** Whether a profile can be chosen for an action. */
export const fits = (action: ChoiceAction | undefined, { employee }: ProfileDataSummary) =>
  !action || !choiceOf(action).unassigned || !employee;

const PARAMETER = "choose";

/** The list where the profiles for an action are chosen. */
export const choicePath = (action: ChoiceAction) => `/profiles?${new URLSearchParams({ [PARAMETER]: action })}`;

export function choiceActionOf(search: URLSearchParams): ChoiceAction | undefined {
  const asked = search.get(PARAMETER);
  return (Object.keys(CHOICES) as ChoiceAction[]).find((action) => action === asked);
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
