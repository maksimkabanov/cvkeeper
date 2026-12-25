import { useMemo, useState } from "react";
import { Alert, Button, Checkbox, Group, Stack, Text, TextInput } from "@mantine/core";
import { useDebouncedValue } from "@mantine/hooks";
import { Search } from "lucide-react";
import { OffersService, ProfileDataService } from "@repo/api-client";
import { useInfiniteList, type FetchPage } from "../../lists/infinite-list";
import { LoadMore } from "../../lists/load-more";
import { ProfileHeading } from "../../profile-data/components/profile-heading";
import { useProfileT } from "../../profile-data/i18n";
import type { ProfileDataSummary } from "../../profile-data/model/types";
import { PEOPLE_MAX, type Offer } from "./offers";
import type { ChangeOffer } from "./use-offer";

/** Chooses profiles of the company for an offer, several at once. */
export function AddPeople({
  offer,
  onDone,
  change,
}: {
  offer: Offer;
  onDone: () => void;
  change: ChangeOffer;
}) {
  const { tr } = useProfileT();
  const [search, setSearch] = useState("");
  const [query] = useDebouncedValue(search.trim(), 300);
  const fetchPage = useMemo<FetchPage<ProfileDataSummary>>(
    () => (cursor) => ProfileDataService.profileDataControllerFindPage(undefined, cursor, query || undefined),
    [query],
  );
  const list = useInfiniteList(fetchPage);
  const [chosen, setChosen] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string>();
  const added = new Set(offer.people.map(({ profileDataId }) => profileDataId));
  const room = PEOPLE_MAX - added.size;

  const add = async () => {
    setBusy(true);
    setProblem(undefined);
    const refused = await change(() =>
      OffersService.offersControllerAddPeople(offer.id, { profileDataIds: chosen }),
    );
    setBusy(false);
    if (refused) setProblem(refused);
    else onDone();
  };

  return (
    <Stack gap="md">
      <TextInput
        data-autofocus
        type="search"
        leftSection={<Search size={16} />}
        placeholder={tr("company.offers.searchProfiles")}
        aria-label={tr("company.offers.searchProfiles")}
        value={search}
        onChange={(event) => setSearch(event.currentTarget.value)}
      />
      <div className="max-h-[45dvh] overflow-y-auto">
        <Stack gap={0}>
          {list.items?.map((profile) => (
            <Checkbox
              key={profile.id}
              className="px-1 py-2"
              checked={added.has(profile.id) || chosen.includes(profile.id)}
              disabled={added.has(profile.id) || (chosen.length >= room && !chosen.includes(profile.id))}
              onChange={({ currentTarget: { checked } }) =>
                setChosen((current) =>
                  checked ? [...current, profile.id] : current.filter((id) => id !== profile.id),
                )
              }
              label={<ProfileHeading profile={profile} size="sm" />}
            />
          ))}
          {list.items?.length === 0 && (
            <Text size="sm" c="dimmed" role="status">
              {tr("resumeEditor.noProfileMatch")}
            </Text>
          )}
          <LoadMore
            hasMore={list.hasMore || !list.items}
            loading={list.loading}
            failed={list.failed}
            onLoadMore={list.items ? list.loadMore : list.reload}
          />
        </Stack>
      </div>
      {problem && <Alert color="yellow" role="alert">{problem}</Alert>}
      <Group justify="flex-end" gap="xs">
        <Button variant="default" onClick={onDone} disabled={busy}>
          {tr("company.cancel")}
        </Button>
        <Button loading={busy} disabled={chosen.length === 0} onClick={() => void add()}>
          {tr("company.offers.addChosen", { count: chosen.length })}
        </Button>
      </Group>
    </Stack>
  );
}
