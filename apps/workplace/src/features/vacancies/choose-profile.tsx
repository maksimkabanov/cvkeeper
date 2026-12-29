import { useMemo, useState } from "react";
import { Stack, Text, TextInput } from "@mantine/core";
import { useDebouncedValue } from "@mantine/hooks";
import { Search } from "lucide-react";
import { ProfileDataService } from "@repo/api-client";
import { useCompany } from "../company/use-company";
import { useInfiniteList, type FetchPage } from "../lists/infinite-list";
import { LoadMore } from "../lists/load-more";
import { ProfileHeading } from "../profile-data/components/profile-heading";
import { useProfileT } from "../profile-data/i18n";
import type { ProfileDataSummary } from "../profile-data/model/types";
import { Modal } from "../windows/windows";

type Props = {
  title: string;
  opened: boolean;
  onClose: () => void;
  onChoose: (profileId: string) => void;
};

/** Asks which profile a vacancy is for; a press on one goes on with it. */
export function ChooseProfile({ title, opened, onClose, onChoose }: Props) {
  return (
    <Modal opened={opened} onClose={onClose} title={title}>
      <Profiles onChoose={onChoose} />
    </Modal>
  );
}

function Profiles({ onChoose }: Pick<Props, "onChoose">) {
  const { tr } = useProfileT();
  const { mayEdit } = useCompany();
  const [search, setSearch] = useState("");
  const [query] = useDebouncedValue(search.trim(), 300);
  const fetchPage = useMemo<FetchPage<ProfileDataSummary>>(
    () => (cursor) => ProfileDataService.profileDataControllerFindPage(undefined, cursor, query || undefined),
    [query],
  );
  const list = useInfiniteList(fetchPage);
  // An employee tailors only what they may propose changes of
  const items = list.items?.filter(({ employeeAccess }) => mayEdit || employeeAccess === "EDIT");

  return (
    <Stack gap="sm">
      <TextInput
        data-autofocus
        type="search"
        leftSection={<Search size={16} />}
        placeholder={tr("vacancies.searchProfiles")}
        aria-label={tr("vacancies.searchProfiles")}
        value={search}
        onChange={(event) => setSearch(event.currentTarget.value)}
      />
      <div className="max-h-[50dvh] overflow-y-auto">
        <ul>
          {items?.map((profile) => (
            <li key={profile.id}>
              <button
                type="button"
                className="w-full cursor-pointer rounded-lg px-3 py-2 text-left hover:bg-primary/10"
                onClick={() => onChoose(profile.id)}
              >
                <ProfileHeading profile={profile} size="sm" />
              </button>
            </li>
          ))}
        </ul>
        {items?.length === 0 && !list.hasMore && (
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
      </div>
    </Stack>
  );
}
