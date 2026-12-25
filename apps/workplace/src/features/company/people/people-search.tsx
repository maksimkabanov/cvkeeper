import { useEffect, useMemo, useState } from "react";
import { Alert, Button, Stack, Text, Title } from "@mantine/core";
import { ArrowLeft } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { PeopleService } from "@repo/api-client";
import { usePageTitle } from "../../page-title/use-page-title";
import { useProfileT } from "../../profile-data/i18n";
import { PEOPLE_MAX } from "../offers/offers";
import { ChosenPeople } from "./chosen-people";
import { PersonCard } from "./person-card";
import { readSearch, requestOf, type FoundPerson, type PeopleFound } from "./search";
import { SearchForm } from "./search-form";

/** Finds people of the company for a project. What is asked for stands in the address. */
export function PeopleSearch() {
  const { tr } = useProfileT();
  usePageTitle(tr("company.search.heading"));
  const [params, setParams] = useSearchParams();
  const address = params.toString();
  const asked = useMemo(() => readSearch(new URLSearchParams(address)), [address]);
  const [attempt, setAttempt] = useState(0);
  const { found, failed, busy } = usePeople(asked, attempt);
  const again = () => setAttempt((count) => count + 1);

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
        <Alert color="red" title={tr("company.search.failed")}>
          <Button size="xs" variant="light" color="red" onClick={again}>
            {tr("profiles.retry")}
          </Button>
        </Alert>
      )}
      <Text role="status" className={found ? undefined : "sr-only"}>
        {found &&
          (found.total === 0
            ? tr("company.search.nobody")
            : found.total > found.items.length
              ? tr("company.search.foundMany", { count: found.total, shown: found.items.length })
              : tr("company.search.found", { count: found.total }))}
      </Text>
      {/* Another search starts with nobody chosen. The form has the address for a key already */}
      {found && found.items.length > 0 && <FoundPeople key={`people ${address}`} people={found.items} />}
    </Stack>
  );
}

/** Those who were found, to choose for an offer. */
function FoundPeople({ people }: { people: FoundPerson[] }) {
  const [chosen, setChosen] = useState<string[]>([]);
  return (
    <>
      <Stack component="ul" gap="sm">
        {people.map((person) => {
          const { id } = person.profiles[0];
          const isChosen = chosen.includes(id);
          return (
            <PersonCard
              key={id}
              person={person}
              chosen={isChosen}
              onChoose={
                isChosen || chosen.length < PEOPLE_MAX
                  ? (add) => setChosen((ids) => (add ? [...ids, id] : ids.filter((other) => other !== id)))
                  : undefined
              }
            />
          );
        })}
      </Stack>
      {chosen.length > 0 && <ChosenPeople profileDataIds={chosen} onClear={() => setChosen([])} />}
    </>
  );
}

type Answer = { found?: PeopleFound; failed: boolean; busy: boolean };

/** Asks again when the search or `attempt` changes. An answer to an earlier search is dropped. */
function usePeople(asked: ReturnType<typeof readSearch>, attempt: number): Answer {
  const [answer, setAnswer] = useState<Answer>({ failed: false, busy: false });
  useEffect(() => {
    const request = requestOf(asked);
    if (!request) return setAnswer({ failed: false, busy: false });
    let current = true;
    setAnswer({ failed: false, busy: true });
    PeopleService.peopleControllerSearch(request).then(
      (found) => current && setAnswer({ found, failed: false, busy: false }),
      () => current && setAnswer({ failed: true, busy: false }),
    );
    return () => {
      current = false;
    };
  }, [asked, attempt]);
  return answer;
}
