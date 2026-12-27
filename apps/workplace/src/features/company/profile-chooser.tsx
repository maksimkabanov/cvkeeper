import { useMemo, useState } from "react";
import { Checkbox, Stack, Text, TextInput } from "@mantine/core";
import { useDebouncedValue } from "@mantine/hooks";
import { Search } from "lucide-react";
import { ProfileDataService } from "@repo/api-client";
import { useInfiniteList, type FetchPage } from "../lists/infinite-list";
import { LoadMore } from "../lists/load-more";
import { SelectFound } from "../lists/select-found";
import { ProfileHeading } from "../profile-data/components/profile-heading";
import { useProfileT } from "../profile-data/i18n";
import type { ProfileDataSummary } from "../profile-data/model/types";

type Props = {
  chosen: string[];
  onChange: (chosen: string[]) => void;
  /** How many may be chosen. */
  max: number;
  /** Those that are there already: ticked, and not to be changed. */
  added?: ReadonlySet<string>;
  disabled?: boolean;
  autoFocus?: boolean;
};

const NONE: ReadonlySet<string> = new Set();

/** Chooses several profiles of the company, with a search over all of them. */
export function ProfileChooser({ chosen, onChange, max, added = NONE, disabled, autoFocus }: Props) {
  const { tr } = useProfileT();
  const [search, setSearch] = useState("");
  const [query] = useDebouncedValue(search.trim(), 300);
  const fetchPage = useMemo<FetchPage<ProfileDataSummary>>(
    () => (cursor) => ProfileDataService.profileDataControllerFindPage(undefined, cursor, query || undefined),
    [query],
  );
  const list = useInfiniteList(fetchPage);

  return (
    <Stack gap="md">
      <TextInput
        data-autofocus={autoFocus}
        type="search"
        leftSection={<Search size={16} />}
        placeholder={tr("company.offers.searchProfiles")}
        aria-label={tr("company.offers.searchProfiles")}
        value={search}
        onChange={(event) => setSearch(event.currentTarget.value)}
      />
      {list.items && (
        <SelectFound
          selected={new Set(chosen)}
          found={list.items.map(({ id }) => id).filter((id) => !added.has(id))}
          complete={!list.hasMore}
          max={max}
          disabled={disabled}
          onAdd={(ids) => onChange([...chosen, ...ids])}
          onClear={() => onChange([])}
        />
      )}
      <div className="max-h-[45dvh] overflow-y-auto">
        <Stack gap={0}>
          {list.items?.map(({ id, ...profile }) => (
            <Checkbox
              key={id}
              className="px-1 py-2"
              checked={added.has(id) || chosen.includes(id)}
              disabled={disabled || added.has(id) || (chosen.length >= max && !chosen.includes(id))}
              onChange={({ currentTarget: { checked } }) =>
                onChange(checked ? [...chosen, id] : chosen.filter((other) => other !== id))
              }
              label={<ProfileHeading profile={{ id, ...profile }} size="sm" />}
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
    </Stack>
  );
}
