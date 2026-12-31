import { Text, UnstyledButton } from "@mantine/core";
import { cn } from "@repo/ui/lib/utils";
import { useProfileT } from "../../profile-data/i18n";
import { LevelDots } from "../../skills/level-dots";
import { dateOf, lengthOf } from "../people/search";
import type { ComparedPerson, ComparedSkill, Comparison } from "./comparison";

/** People in rows, technologies in columns. It scrolls sideways, and the names stay in sight. */
export function ComparisonTable({
  comparison: { skills, people },
  busy,
  onPerson,
}: {
  comparison: Comparison;
  /** Other columns are on their way. */
  busy: boolean;
  onPerson: (person: ComparedPerson) => void;
}) {
  const { tr } = useProfileT();
  return (
    <div
      role="region"
      aria-label={tr("company.compare.heading")}
      aria-busy={busy}
      // Or the keyboard could not scroll it
      tabIndex={0}
      className={cn("overflow-x-auto rounded-lg border border-border", busy && "opacity-60")}
    >
      <table className="w-full border-collapse text-left text-sm">
        <thead>
          <tr className="border-b border-border">
            <th scope="col" className="sticky -left-px z-1 bg-background px-3 py-2 font-semibold">
              {tr("company.compare.person")}
            </th>
            {skills.map((name) => (
              <th key={name} scope="col" className="min-w-40 px-3 py-2 align-bottom font-semibold wrap-anywhere">
                {name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {people.map((person) => (
            <tr key={person.id}>
              <th
                scope="row"
                className="sticky -left-px z-1 max-w-36 min-w-28 bg-background px-3 py-2 align-top font-medium sm:max-w-60 sm:min-w-44"
              >
                <UnstyledButton
                  fz="sm"
                  fw={600}
                  className="wrap-anywhere hover:underline pointer-coarse:min-h-10"
                  aria-label={tr("company.skillLevels.title", { name: person.fullName })}
                  onClick={() => onPerson(person)}
                >
                  {person.fullName}
                </UnstyledButton>
              </th>
              {person.skills.map((skill, index) => (
                <td key={skills[index]} className="px-3 py-2 align-top">
                  <Cell skill={skill} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Cell({ skill: { level, proposedLevel, named, months, current, lastUsed } }: { skill: ComparedSkill }) {
  const { tr, locale } = useProfileT();
  const last = current ? tr("company.search.now") : lastUsed && dateOf(lastUsed, locale);
  return (
    <>
      {level ? (
        <span className="flex items-center gap-1.5 font-medium">
          <LevelDots level={level} />
          {tr(`skills.levels.${level}`)}
        </span>
      ) : (
        // Nobody has set one: that is no low level. Of what no profile names it goes without saying
        (named || proposedLevel) && <Text size="sm">{tr("company.compare.noLevel")}</Text>
      )}
      {proposedLevel && (
        <Text size="sm">{tr("company.compare.proposed", { level: tr(`skills.levels.${proposedLevel}`) })}</Text>
      )}
      <Text size="sm" c="dimmed">
        {!named
          ? tr("company.compare.notNamed")
          : months > 0
            ? lengthOf(months, locale)
            : tr("company.search.noDates")}
        {named && months > 0 && last && (
          <>
            {" "}
            <span className="whitespace-nowrap">· {last}</span>
          </>
        )}
      </Text>
    </>
  );
}
