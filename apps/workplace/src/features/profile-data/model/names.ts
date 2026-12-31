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
