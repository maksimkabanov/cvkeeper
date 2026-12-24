import { titleSchema } from "./schema";
import type { ProfileDataSummary } from "./types";

/**
 * How a list names a profile. People keep profiles of their own, so the title
 * they gave leads; a company keeps those of its employees, so the person leads
 * (the one chosen, else the one the resume names) and the title is a detail. The project is shown next to the main line.
 */
export function profileHeading(
  profile: Pick<ProfileDataSummary, "title" | "name" | "label"> & Partial<Pick<ProfileDataSummary, "employee">>,
  owner: "PERSONAL" | "COMPANY",
): { main: string; details: string[] } {
  const label = profile.label ? [profile.label] : [];
  const person = profile.employee?.fullName || profile.name;
  return owner === "COMPANY" && person
    ? { main: person, details: [...label, profile.title] }
    : { main: profile.title, details: label };
}

/** A number this function added: at most two digits, so a year stays. */
const COUNTER = / \d{1,2}$/;

const same = (text: string) => text.trim().toLowerCase();

/** `base`, or with the first number from 2 that no taken title has: `CV 2`. */
export function freeTitle(base: string, taken: string[]): string {
  const used = new Set(taken.map(same));
  if (!used.has(same(base))) return base;
  const stem = base.trim().replace(COUNTER, "");
  for (let number = 2; ; number += 1) {
    const suffix = ` ${number}`;
    const room = (titleSchema.maxLength ?? Infinity) - suffix.length;
    const title = `${stem.slice(0, room)}${suffix}`;
    if (!used.has(same(title))) return title;
  }
}
