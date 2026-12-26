import type { ProfileData } from "../../profile-data/model/types";
import { parsePrintChoice, type PrintChoice } from "./print-choice";

/** What a resume looks like, as the api keeps it with its profile. */
export type ProfileLook = NonNullable<ProfileData["look"]>;

/** The look saved with a profile; undefined until there is one. */
export const lookOfProfile = ({ look }: Pick<ProfileData, "look">): PrintChoice | undefined =>
  look ? parsePrintChoice(look) : undefined;

/** A look as text, the same for equal ones: settings are compared without those that are not set, in any order. */
export function lookKey(look: PrintChoice | undefined): string {
  if (!look) return "";
  const settings = Object.entries(look.settings)
    .filter(([, value]) => value !== undefined)
    .sort(([a], [b]) => (a < b ? -1 : 1));
  return JSON.stringify([look.templateId, settings]);
}
