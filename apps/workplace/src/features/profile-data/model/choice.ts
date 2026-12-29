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
  /** Only for profiles without an employee, or only for those with one. */
  employee?: "none" | "some";
  /** Also for employees who only read what the company shares with them. */
  readers?: true;
};

/** They are printed one after another, a second or two each, while the page is open. */
const PDFS_MAX = 20;

/** More are not compared by eye. */
const SIDE_BY_SIDE_MAX = 10;

/** Each becomes a row with fields that the manager looks through. */
const EMPLOYEES_MAX = 200;

/** What is done with several profiles once they are chosen in the list. */
export const CHOICES = {
  replace: { title: "profileReplace.title", page: "/profiles/replace" },
  tailor: {
    title: "company.tailoring.title",
    page: TAILOR_MANY_ROUTE,
    max: requestSchema("CreateTailoringsDto").properties?.profileIds?.maxItems ?? 1,
    company: true,
  },
  pdfs: { title: "profiles.choice.pdfs", max: PDFS_MAX, readers: true },
  sideBySide: { title: "profiles.sideBySide.action", max: SIDE_BY_SIDE_MAX, readers: true },
  look: { title: "profiles.choice.look" },
  sharing: { title: "company.sharing.many", company: true, employee: "some" },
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
    employee: "none",
  },
  offer: { title: "company.search.toOffer", max: PEOPLE_MAX, company: true },
} as const satisfies Record<string, Choice>;
export type ChoiceAction = keyof typeof CHOICES;

export const choiceOf = (action: ChoiceAction): Choice => CHOICES[action];

/** Whose resume each profile of the list is; a profile it has not shown yet is missing. */
export type Employees = ReadonlyMap<string, string | undefined>;

/** Those of the chosen profiles an action can be done with. One the list has not shown yet is taken: the api checks it. */
export function fitting(action: ChoiceAction, chosen: Iterable<string>, employees: Employees): string[] {
  const { employee } = choiceOf(action);
  return [...chosen].filter(
    (id) => !employee || !employees.has(id) || (employees.get(id) !== undefined) === (employee === "some"),
  );
}

const PARAMETER = "choose";
/** Profiles are chosen, and what for is decided after it. */
export const ANY = "any";
/** What the address asks to choose profiles for. */
export type AskedChoice = ChoiceAction | typeof ANY;

/** The list where the profiles for an action are chosen. */
export const choicePath = (action: ChoiceAction) => `/profiles?${new URLSearchParams({ [PARAMETER]: action })}`;

export function choiceAskedOf(search: URLSearchParams): AskedChoice | undefined {
  const asked = search.get(PARAMETER);
  if (asked === ANY) return ANY;
  return (Object.keys(CHOICES) as ChoiceAction[]).find((action) => action === asked);
}

/** The address with the choice of profiles, or without it; the rest of it stays. */
export function withChoice(search: URLSearchParams, asked: AskedChoice | undefined): URLSearchParams {
  const next = new URLSearchParams(search);
  if (asked) next.set(PARAMETER, asked);
  else next.delete(PARAMETER);
  return next;
}

/** The ids of the chosen profiles, as the state of the address of the next page keeps them over a reload. */
export const choiceState = (chosen: Iterable<string>) => ({ profileIds: [...chosen] });

export function chosenOf(state: unknown): string[] {
  const { profileIds } = (typeof state === "object" && state !== null ? state : {}) as { profileIds?: unknown };
  return Array.isArray(profileIds) ? profileIds.filter((id) => typeof id === "string") : [];
}

/** Whether arranged profiles have the whole group: another one comes after it. */
export function hasWholeGroup(profiles: ProfileDataSummary[], group: ProfileGroup, key: string): boolean {
  const last = profiles[profiles.length - 1];
  return last !== undefined && groupKeyOf(last, group) !== key;
}
