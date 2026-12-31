import type { PeopleService } from "@repo/api-client";
import { isSkill, SKILL_MAX_LENGTH } from "../people/search";

export type Comparison = Awaited<ReturnType<typeof PeopleService.peopleControllerCompare>>;
export type ComparedPerson = Comparison["people"][number];
export type ComparedSkill = ComparedPerson["skills"][number];

/** As the api allows. */
export const COMPARED_PEOPLE_MAX = 50;
export const COMPARED_SKILLS_MAX = 20;

export type Compared = {
  employeeIds: string[];
  /** The columns; undefined while nobody has chosen any, and the api takes the most common ones. */
  skills?: string[];
};

/** Who is compared in what, from the address. Whatever the api would refuse is left out. */
export function readCompared(params: URLSearchParams): Compared {
  const ids = (params.get("people") ?? "").split(",").filter((id) => id && id.length <= 64);
  const skills = params
    .getAll("skill")
    .map((name) => name.trim())
    .filter((name) => isSkill(name) && name.length <= SKILL_MAX_LENGTH)
    .slice(0, COMPARED_SKILLS_MAX);
  return {
    employeeIds: [...new Set(ids)].slice(0, COMPARED_PEOPLE_MAX),
    ...(params.has("skill") && { skills }),
  };
}

/** Ids only: an address gets into histories and logs, where names do not belong. */
export function writeCompared({ employeeIds, skills }: Compared): URLSearchParams {
  const params = new URLSearchParams({ people: employeeIds.join(",") });
  // An empty one tells "none" from "not chosen yet"
  for (const name of skills?.length === 0 ? [""] : (skills ?? [])) params.append("skill", name);
  return params;
}

export const comparisonAddress = (compared: Compared) => `/employees/compare?${writeCompared(compared).toString()}`;

/** The state of a comparison opened from the search of people. */
export const FROM_SEARCH = { fromSearch: true };
export const isFromSearch = (state: unknown): boolean =>
  typeof state === "object" && state !== null && "fromSearch" in state;
