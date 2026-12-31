import type { useProfileT } from "../../profile-data/i18n";
import type { Sheet, SheetCell } from "../../downloads/model/xlsx";
import type { Comparison } from "./comparison";
import { textsOf } from "./comparison-texts";

type Translation = Pick<ReturnType<typeof useProfileT>, "tr" | "locale">;

/** The table as the page shows it, and one with a line for each person and technology, to filter and to sum up. */
export function comparisonSheets({ skills, people }: Comparison, translation: Translation): Sheet[] {
  const { tr } = translation;
  const file = (key: string) => tr(`company.compare.file.${key}`);
  const yesNo = (value: boolean) => file(value ? "yes" : "no");

  const table = people.map((person): SheetCell[] => [
    person.fullName,
    ...person.skills.map((skill) => {
      const { level, proposed, time, last } = textsOf(skill, translation);
      return [level, proposed, [time, last].filter(Boolean).join(" · ")].filter(Boolean).join("\n");
    }),
  ]);
  const details = people.flatMap((person) =>
    person.skills.map(
      ({ level, proposedLevel, named, months, current, lastUsed }, index): SheetCell[] => [
        person.fullName,
        skills[index],
        level ?? undefined,
        level ? tr(`skills.levels.${level}`) : undefined,
        level || proposedLevel ? yesNo(level !== null) : undefined,
        proposedLevel ?? undefined,
        yesNo(named),
        months > 0 ? Math.round((months / 12) * 10) / 10 : undefined,
        // As the resume has it, "2022-03": so it sorts by time
        lastUsed ?? undefined,
        months > 0 ? yesNo(current) : undefined,
      ],
    ),
  );
  return [
    {
      name: file("table"),
      rows: [[tr("company.compare.person"), ...skills], ...table],
      widths: [28, 26],
    },
    {
      name: file("details"),
      rows: [
        [
          tr("company.compare.person"),
          file("skill"),
          file("levelNumber"),
          file("level"),
          file("confirmed"),
          file("proposedLevel"),
          file("named"),
          file("years"),
          file("lastUsed"),
          file("current"),
        ],
        ...details,
      ],
      widths: [28, 22, 12, 16, 16, 16, 14, 10, 14, 14],
      filtered: true,
    },
  ];
}
