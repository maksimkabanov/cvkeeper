import type { useProfileT } from "../../profile-data/i18n";
import { dateOf, lengthOf } from "../people/search";
import type { ComparedSkill } from "./comparison";

type Translation = Pick<ReturnType<typeof useProfileT>, "tr" | "locale">;

/** What a cell says, on the page and in the Excel file. */
export function textsOf(
  { level, proposedLevel, named, months, current, lastUsed }: ComparedSkill,
  { tr, locale }: Translation,
) {
  const levelName = (value: number) => tr(`skills.levels.${value}`);
  return {
    // Nobody has set one: that is no low level. Of what no profile names it goes without saying
    level: level ? levelName(level) : named || proposedLevel ? tr("company.compare.noLevel") : undefined,
    proposed: proposedLevel ? tr("company.compare.proposed", { level: levelName(proposedLevel) }) : undefined,
    time: !named
      ? tr("company.compare.notNamed")
      : months > 0
        ? lengthOf(months, locale)
        : tr("company.search.noDates"),
    last:
      named && months > 0
        ? current
          ? tr("company.search.now")
          : lastUsed
            ? dateOf(lastUsed, locale)
            : undefined
        : undefined,
  };
}
