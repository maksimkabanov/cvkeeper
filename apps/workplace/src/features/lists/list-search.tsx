import { useState } from "react";
import { TextInput } from "@mantine/core";
import { useDebouncedValue } from "@mantine/hooks";
import { Search } from "lucide-react";

/** So few are seen at a glance, without a search. */
const SEARCH_FROM = 5;

/** The api refuses a longer search. */
const SEARCH_MAX_LENGTH = 200;

/** What the user types to search a paged list, and what the api is asked for a moment later. */
export function useListSearch() {
  const [typed, setTyped] = useState("");
  const [settled] = useDebouncedValue(typed.trim(), 300);
  // An emptied field shows all of them at once
  return { typed, setTyped, query: typed.trim() && settled };
}

/** The field over a paged list that the server searches; it is there once the list is long. */
export function ListSearch({
  label,
  search: { typed, setTyped, query },
  list: { items, hasMore },
}: {
  label: string;
  search: ReturnType<typeof useListSearch>;
  list: { items: unknown[] | undefined; hasMore: boolean };
}) {
  if (!typed && !query && !hasMore && (items?.length ?? 0) <= SEARCH_FROM) return null;
  return (
    <TextInput
      type="search"
      leftSection={<Search size={16} />}
      placeholder={label}
      aria-label={label}
      value={typed}
      maxLength={SEARCH_MAX_LENGTH}
      onChange={(event) => setTyped(event.currentTarget.value)}
      className="w-full md:w-80"
    />
  );
}
