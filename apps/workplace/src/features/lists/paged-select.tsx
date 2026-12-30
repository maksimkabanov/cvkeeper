import { useMemo, useRef, useState, type ReactNode } from "react";
import { Loader, Select, Text, type SelectProps } from "@mantine/core";
import { useDebouncedValue } from "@mantine/hooks";
import { useProfileT } from "../profile-data/i18n";
import { type Page, useInfiniteList } from "./infinite-list";

/** The options that are no items: Mantine's own button that clears a field is out of reach of the keyboard. */
const NOBODY = "";
const RETRY = " retry";

type Props<T> = Omit<SelectProps, "value" | "onChange" | "data" | "filter" | "renderOption"> & {
  /** The chosen item; shown even when its page is not loaded. */
  value: T | undefined;
  onChange: (item: T | null) => void;
  labelOf: (item: T) => string;
  renderItem: (item: T) => ReactNode;
  /** The key of the list with this search. */
  keyOf: (search: string) => readonly unknown[];
  fetchPage: (search: string | undefined, cursor: string | undefined, signal: AbortSignal) => Promise<Page<T>>;
  /** Names the option that chooses nobody; without it there is none. */
  nobody?: string;
  notFound: string;
};

/**
 * Chooses one of the records of a paged list of the api: asks for them when it opens, page by page as it scrolls, and
 * lets the server search. Never counts on having all of them.
 */
export function PagedSelect<T extends { id: string }>({
  value,
  onChange,
  labelOf,
  renderItem,
  keyOf,
  fetchPage,
  nobody,
  notFound,
  rightSection,
  ...props
}: Props<T>) {
  const { tr } = useProfileT();
  const [opened, setOpened] = useState(false);
  const [search, setSearch] = useState("");
  // The input shows the chosen one: that is no search
  const typed = value && search === labelOf(value) ? "" : search.trim();
  const [query] = useDebouncedValue(typed, 300);
  const list = useInfiniteList<T>(
    keyOf(query),
    opened ? (cursor, signal) => fetchPage(query || undefined, cursor, signal) : undefined,
    { keepsShown: true },
  );

  const byId = useMemo(() => new Map(list.items?.map((item) => [item.id, item])), [list.items]);
  const shown = value && !byId.has(value.id) ? [value, ...byId.values()] : [...byId.values()];
  const failed = list.failed && opened;
  /** Trying again keeps the list open, though an option closes it. */
  const retrying = useRef(false);

  return (
    <Select
      {...props}
      data={[
        ...(nobody !== undefined && value ? [{ value: NOBODY, label: nobody }] : []),
        // Always among them, as Mantine takes the text of the field from there
        ...shown.map((item) => ({ value: item.id, label: labelOf(item) })),
        ...(failed ? [{ value: RETRY, label: `${tr("lists.loadMoreFailed")}. ${tr("lists.retry")}` }] : []),
      ]}
      value={value?.id ?? null}
      onChange={(id) => {
        if (id === RETRY) {
          retrying.current = true;
          return list.items ? list.loadMore() : list.reload();
        }
        if (id === NOBODY) return onChange(null);
        const item = id === null ? undefined : id === value?.id ? value : byId.get(id);
        if (item) onChange(item);
      }}
      dropdownOpened={opened}
      onDropdownOpen={() => setOpened(true)}
      onDropdownClose={() => {
        if (!retrying.current) setOpened(false);
        retrying.current = false;
      }}
      allowDeselect={false}
      searchable
      searchValue={search}
      onSearchChange={setSearch}
      // The server has searched already: only what is there without a search goes
      filter={({ options, search }) =>
        search.trim()
          ? options.filter((option) => "value" in option && (byId.has(option.value) || option.value === RETRY))
          : options
      }
      nothingFoundMessage={list.items && !list.loading ? notFound : undefined}
      renderOption={({ option }) => {
        const item = byId.get(option.value) ?? (option.value === value?.id ? value : undefined);
        return item ? (
          renderItem(item)
        ) : (
          <Text size="sm" c={option.value === RETRY ? "red" : "dimmed"} className="wrap-anywhere">
            {option.label}
          </Text>
        );
      }}
      rightSection={opened && list.loading ? <Loader size="xs" /> : rightSection}
      scrollAreaProps={{ onBottomReached: list.loadMore }}
    />
  );
}
