import { useMemo, useState } from "react";
import { skipToken, useQuery } from "@tanstack/react-query";
import { Button, Stack, Text, Title } from "@mantine/core";
import { ArrowLeft } from "lucide-react";
import { Link, useLocation, useSearchParams } from "react-router";
import { PeopleService } from "@repo/api-client";
import { LoadFailed } from "../../../components/load-failed";
import { SelectFound } from "../../lists/select-found";
import { usePageTitle } from "../../page-title/use-page-title";
import { useProfileT } from "../../profile-data/i18n";
import { PEOPLE_MAX } from "../offers/offers";
import { type Chosen, chosenBefore, ChosenPeople } from "./chosen-people";
import { PersonCard } from "./person-card";
import { readSearch, requestOf, type FoundPerson, type PeopleFound } from "./search";
import { SearchForm } from "./search-form";

/** Finds people of the company for a project. What is asked for stands in the address. */
export function PeopleSearch() {
  const { tr } = useProfileT();
  usePageTitle(tr("company.search.heading"));
  const [params, setParams] = useSearchParams();
  const { state } = useLocation();
  const address = params.toString();
  const asked = useMemo(() => readSearch(new URLSearchParams(address)), [address]);
  const { found, failed, busy, again } = usePeople(asked);
  /** The profiles of those chosen, with the employees they are of. Another search adds to them. */
  const [chosen, setChosen] = useState<Chosen>(() => chosenBefore(state));
  const everybody = found ? [...found.items, ...found.withoutLevel] : [];
  const shown = everybody.filter((person) => isChosen(person, chosen)).length;

  return (
    <Stack gap="lg" maw={800}>
      <Button
        component={Link}
        to="/employees"
        variant="subtle"
        leftSection={<ArrowLeft size={16} />}
        className="-ml-3 self-start"
      >
        {tr("company.employees.title")}
      </Button>
      <div>
        <Title order={1} size="h2">
          {tr("company.search.heading")}
        </Title>
        <Text c="dimmed" mt={4}>
          {tr("company.search.description")}
        </Text>
      </div>
      <SearchForm
        // "Back" of the browser brings another search
        key={address}
        asked={asked}
        busy={busy}
        onSearch={(search) => (search.toString() === address ? again() : setParams(search))}
      />
      {failed && (
        <LoadFailed title={tr("company.search.failed")} onRetry={again} />
      )}
      <Text role="status" className={found ? undefined : "sr-only"}>
        {found &&
          (everybody.length === 0
            ? tr("company.search.nobody")
            : found.total > found.items.length
              ? tr("company.search.foundMany", { count: found.total, shown: found.items.length })
              : tr("company.search.found", { count: found.total }))}
      </Text>
      {found && found.items.length > 0 && <FoundPeople people={found.items} chosen={chosen} onChange={setChosen} />}
      {found && found.withoutLevel.length > 0 && (
        <Stack component="section" gap="sm">
          <div>
            <Title order={2} size="h4">
              {tr("company.search.withoutLevel", { count: found.withoutLevelTotal })}
            </Title>
            <Text size="sm" c="dimmed">
              {tr("company.search.withoutLevelHint")}
            </Text>
          </div>
          <FoundPeople people={found.withoutLevel} chosen={chosen} onChange={setChosen} />
        </Stack>
      )}
      {chosen.size > 0 && (
        <ChosenPeople
          chosen={chosen}
          skills={asked.skills}
          hidden={found ? chosen.size - shown : 0}
          onClear={() => setChosen(new Map())}
        />
      )}
    </Stack>
  );
}

/** Another search may find another profile of the same person: they are chosen all the same. */
const isChosen = ({ profiles }: FoundPerson, chosen: Chosen) => profiles.some(({ id }) => chosen.has(id));

/** With these people, by the profile that fits best. */
const withPeople = (chosen: Chosen, people: FoundPerson[]): Chosen =>
  new Map([...chosen, ...people.map(({ employee, profiles }) => [profiles[0].id, employee?.id] as const)]);

/** Those who were found, to choose for an offer or to compare. */
function FoundPeople({
  people,
  chosen,
  onChange,
}: {
  people: FoundPerson[];
  chosen: Chosen;
  onChange: (chosen: Chosen) => void;
}) {
  const others = people.filter((person) => !isChosen(person, chosen)).map(({ profiles }) => profiles[0].id);
  return (
    <>
      <SelectFound
        selected={new Set(chosen.keys())}
        found={others}
        max={PEOPLE_MAX}
        onAdd={(ids) => onChange(withPeople(chosen, people.filter(({ profiles }) => ids.includes(profiles[0].id))))}
      />
      <Stack component="ul" gap="sm">
        {people.map((person) => {
          const { id } = person.profiles[0];
          const ticked = isChosen(person, chosen);
          return (
            <PersonCard
              key={id}
              person={person}
              chosen={ticked}
              onChoose={
                ticked || chosen.size < PEOPLE_MAX
                  ? (add) =>
                      onChange(
                        add
                          ? withPeople(chosen, [person])
                          : new Map([...chosen].filter(([other]) => !person.profiles.some((profile) => profile.id === other))),
                      )
                  : undefined
              }
            />
          );
        })}
      </Stack>
    </>
  );
}

/** Asks when the search changes, or `again`. */
function usePeople(asked: ReturnType<typeof readSearch>) {
  const request = requestOf(asked);
  const { data, isError, isFetching, refetch } = useQuery({
    queryKey: ["company", "people", request],
    queryFn: request ? ({ signal }): Promise<PeopleFound> => PeopleService.peopleControllerSearch(request, signal) : skipToken,
  });
  return { found: data, failed: isError && !isFetching, busy: isFetching, again: () => void refetch() };
}
