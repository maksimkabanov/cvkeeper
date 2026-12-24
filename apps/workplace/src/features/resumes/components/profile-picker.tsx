import { useMemo, useState } from "react";
import { Loader, Select, Text } from "@mantine/core";
import { useDebouncedValue } from "@mantine/hooks";
import { ProfileDataService } from "@repo/api-client";
import { useCompany } from "../../company/use-company";
import { useInfiniteList, type FetchPage } from "../../lists/infinite-list";
import { ProfileHeading, type NamedProfile } from "../../profile-data/components/profile-heading";
import { useProfileT } from "../../profile-data/i18n";
import { profileHeading } from "../../profile-data/model/names";
import type { ProfileDataSummary } from "../../profile-data/model/types";

/**
 * Picks profile data from the user's list of summaries, which it reads itself:
 * page by page as the dropdown scrolls, searched by title, project and
 * employee on the server. Options are named like the cards of `/profiles`.
 */
export function ProfilePicker({
  value,
  onChange,
}: {
  /** The chosen profile; shown even when its page is not loaded. */
  value: NamedProfile | undefined;
  onChange: (profile: NamedProfile) => void;
}) {
  const { tr } = useProfileT();
  const { manages } = useCompany();
  const headingOf = (profile: NamedProfile) => profileHeading(profile, manages ? "COMPANY" : "PERSONAL");
  const mainOf = (profile: NamedProfile) => headingOf(profile).main;
  const [search, setSearch] = useState("");
  // The input shows the chosen profile once picked: that is no search.
  const typed = value && search === mainOf(value) ? "" : search.trim();
  const [query] = useDebouncedValue(typed, 300);

  const fetchPage = useMemo<FetchPage<ProfileDataSummary>>(
    () => (cursor) =>
      ProfileDataService.profileDataControllerFindPage(undefined, cursor, query || undefined),
    [query],
  );
  const list = useInfiniteList(fetchPage);

  // The chosen profile may be on a page that is not loaded.
  const profiles = useMemo(() => {
    const items: NamedProfile[] = list.items ?? [];
    return value && !query && !items.some((item) => item.id === value.id)
      ? [value, ...items]
      : items;
  }, [list.items, value, query]);
  const byId = useMemo(() => new Map(profiles.map((profile) => [profile.id, profile])), [profiles]);

  // The field holds only what leads; the rest of the chosen name is below it.
  const notes = value && [value.project, ...headingOf(value).details].filter(Boolean);

  return (
    <div>
      <Select
        label={tr("resumeEditor.profileLabel")}
        description={tr("resumeEditor.profileHint")}
        // On narrow screens the field stands over the resume and leaves the room to it
        classNames={{ description: "max-lg:hidden" }}
        data={profiles.map((profile) => ({ value: profile.id, label: mainOf(profile) }))}
        value={value?.id ?? null}
        onChange={(id) => {
          const profile = id === null ? undefined : byId.get(id);
          if (profile) onChange(profile);
        }}
        allowDeselect={false}
        searchable
        searchValue={search}
        onSearchChange={setSearch}
        renderOption={({ option }) => {
          const profile = byId.get(option.value);
          return profile && <ProfileHeading profile={profile} size="sm" />;
        }}
        // The server already filtered.
        filter={({ options }) => options}
        nothingFoundMessage={list.loading ? undefined : tr("resumeEditor.noProfileMatch")}
        rightSection={list.loading ? <Loader size="xs" /> : undefined}
        scrollAreaProps={{ onBottomReached: list.loadMore }}
      />
      {notes && notes.length > 0 && (
        <Text size="xs" c="dimmed" mt={4} className="wrap-anywhere max-lg:hidden">
          {notes.join(" · ")}
        </Text>
      )}
    </div>
  );
}
