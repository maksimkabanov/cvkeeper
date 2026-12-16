import { useMemo, useState } from "react";
import { Loader, Select, Text } from "@mantine/core";
import { useDebouncedValue } from "@mantine/hooks";
import { ProfileDataService } from "@repo/api-client";
import { useInfiniteList, type FetchPage } from "../../lists/infinite-list";
import { useProfileT } from "../../profile-data/i18n";
import type { ProfileDataSummary } from "../../profile-data/model/types";

export type PickedProfile = { id: string; title: string };

/**
 * Picks profile data for a resume from the organization's list, read page by
 * page as the dropdown scrolls and searched by title and project on the server.
 */
export function ProfilePicker({
  orgId,
  value,
  onChange,
}: {
  orgId: string;
  /** The chosen profile; shown even when its page is not loaded. */
  value: PickedProfile | undefined;
  onChange: (profile: PickedProfile) => void;
}) {
  const { tr } = useProfileT();
  const [search, setSearch] = useState("");
  // The input shows the chosen title once picked: that is no search.
  const typed = search === value?.title ? "" : search.trim();
  const [query] = useDebouncedValue(typed, 300);

  const fetchPage = useMemo<FetchPage<ProfileDataSummary>>(
    () => (cursor) =>
      ProfileDataService.profileDataControllerFindPage(orgId, undefined, cursor, query || undefined),
    [orgId, query],
  );
  const list = useInfiniteList(fetchPage);

  const data = useMemo(() => {
    const options = (list.items ?? []).map((profile) => ({ value: profile.id, label: profile.title }));
    if (value && !options.some((option) => option.value === value.id) && !query) {
      options.unshift({ value: value.id, label: value.title });
    }
    return options;
  }, [list.items, value, query]);

  // The search finds projects too, so an option shows its own.
  const projects = useMemo(
    () => new Map((list.items ?? []).map((profile) => [profile.id, profile.project])),
    [list.items],
  );

  return (
    <Select
      label={tr("resumeEditor.profileLabel")}
      description={tr("resumeEditor.profileHint")}
      data={data}
      value={value?.id ?? null}
      onChange={(id) => {
        const option = data.find((candidate) => candidate.value === id);
        if (option) onChange({ id: option.value, title: option.label });
      }}
      allowDeselect={false}
      searchable
      searchValue={search}
      onSearchChange={setSearch}
      renderOption={({ option }) => (
        <div className="min-w-0">
          <Text size="sm">{option.label}</Text>
          {projects.get(option.value) && (
            <Text size="xs" c="dimmed">
              {projects.get(option.value)}
            </Text>
          )}
        </div>
      )}
      // The server already filtered.
      filter={({ options }) => options}
      nothingFoundMessage={list.loading ? undefined : tr("resumeEditor.noProfileMatch")}
      rightSection={list.loading ? <Loader size="xs" /> : undefined}
      scrollAreaProps={{ onBottomReached: list.loadMore }}
    />
  );
}
