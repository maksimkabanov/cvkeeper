import { Card, Checkbox, Group, Stack, Text } from "@mantine/core";
import { Link } from "react-router";
import { useProfileT } from "../../profile-data/i18n";
import { profileHeading } from "../../profile-data/model/names";
import { LevelButton } from "../skill-levels/skill-levels-window";
import { useSetSkillLevel } from "../skill-levels/skill-levels-query";
import { dateOf, lengthOf, type FoundPerson, type FoundProfile, type FoundSkill } from "./search";

/** The name of a profile and the parts below it, as the lists of a company show them. */
const headingOf = (profile: FoundProfile, employee: FoundPerson["employee"]) =>
  profileHeading({ ...profile, employee }, "COMPANY");

/** Somebody who was found: the profile that fits best, why it does, and their other ones. */
export function PersonCard({
  person: { employee, levels, profiles },
  chosen,
  onChoose,
}: {
  person: FoundPerson;
  /** Whether the profile that fits best goes into an offer. */
  chosen: boolean;
  /** Undefined when no more people can be chosen. */
  onChoose: ((chosen: boolean) => void) | undefined;
}) {
  const { tr } = useProfileT();
  const setLevel = useSetSkillLevel(employee?.id);
  const [best, ...others] = profiles;
  const { main, details } = headingOf(best, employee);
  return (
    <Card withBorder radius="lg" padding="md" component="li">
      <Stack gap="xs">
        <Group justify="space-between" align="flex-start" wrap="nowrap" gap="sm">
          <div className="min-w-0">
            <Text component={Link} to={`/profiles/${best.id}`} fw={600} size="lg" className="wrap-anywhere hover:underline">
              {main}
            </Text>
            <Text size="sm" c="dimmed" className="wrap-anywhere">
              {[...details, best.project].filter(Boolean).join(" · ")}
            </Text>
          </div>
          <Checkbox
            size="md"
            className="shrink-0 p-1"
            aria-label={tr("company.search.choose", { name: main })}
            checked={chosen}
            disabled={!onChoose}
            onChange={(event) => onChoose?.(event.currentTarget.checked)}
          />
        </Group>
        {best.language && (
          <Text size="sm" className="wrap-anywhere">
            {[best.language.language, best.language.fluency].filter(Boolean).join(": ")}
          </Text>
        )}
        {best.skills.map((skill, index) => (
          <div key={skill.name} className="flex items-start justify-between gap-3">
            <div className="min-w-0 pt-1">
              <SkillFound skill={skill} />
            </div>
            {/* A level is of a person, and nobody is chosen for some profiles */}
            {setLevel && (
              <LevelButton
                name={skill.name}
                level={levels[index]?.level ?? null}
                onLevel={(level) => setLevel(skill.name, level)}
              />
            )}
          </div>
        ))}
        {others.length > 0 && (
          <Text size="sm" c="dimmed" className="wrap-anywhere">
            {tr("company.search.otherProfiles")}{" "}
            {others.map((profile, index) => (
              <span key={profile.id}>
                {index > 0 && ", "}
                <Link to={`/profiles/${profile.id}`} className="underline">
                  {[profile.title, profile.project].filter(Boolean).join(" · ")}
                </Link>
              </span>
            ))}
          </Text>
        )}
      </Stack>
    </Card>
  );
}

/** How long somebody worked with a technology. It opens to where the number comes from. */
function SkillFound({ skill: { name, months, entries } }: { skill: FoundSkill }) {
  const { tr, locale } = useProfileT();
  if (entries.length === 0) {
    return (
      <Text size="sm" className="wrap-anywhere">
        <b>{name}</b>: {tr("company.search.onlyListed")}
      </Text>
    );
  }
  return (
    <details className="text-sm">
      <summary className="cursor-pointer wrap-anywhere pointer-coarse:py-2">
        <b>{name}</b>: {months > 0 ? lengthOf(months, locale) : tr("company.search.noDates")}
      </summary>
      <ul className="mt-1 space-y-1 border-l border-border pl-3">
        {entries.map(({ section, name: place, position, startDate, endDate }, index) => (
          <li key={index} className="wrap-anywhere">
            {[position, place].filter(Boolean).join(", ") || tr(`profileEditor.sections.${section}.title`)}
            <Text span size="sm" c="dimmed">
              {" · "}
              {startDate
                ? `${dateOf(startDate, locale)} – ${endDate ? dateOf(endDate, locale) : tr("company.search.now")}`
                : tr("company.search.notCounted")}
            </Text>
          </li>
        ))}
      </ul>
    </details>
  );
}
