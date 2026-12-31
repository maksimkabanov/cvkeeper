import type { QueryClient } from "@tanstack/react-query";
import { changeLists } from "../lists/change-lists";
import type { ProfileDataSummary } from "./model/types";

type Marks = Partial<Pick<ProfileDataSummary, "isShared" | "editsReady">>;

/** Shows on the cards of a profile in loaded lists what has just become known of it. A list loaded later has it from the api. */
export function markProfile(client: QueryClient, profileId: string, marks: Marks) {
  const isStale = (item: ProfileDataSummary) =>
    item.id === profileId && (Object.keys(marks) as (keyof Marks)[]).some((mark) => item[mark] !== marks[mark]);
  changeLists<ProfileDataSummary>(
    client,
    ["profiles"],
    (items) => items.map((item) => (isStale(item) ? { ...item, ...marks } : item)),
    isStale,
  );
}
