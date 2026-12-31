import { useCallback, useMemo, useState } from "react";
import { ProfileDataService } from "@repo/api-client";
import { preferenceOf, setPreference } from "../../preferences/preferences";
import { useInfiniteList, type FetchPage } from "../../lists/infinite-list";
import {
  arrangeProfiles,
  type Arrangement,
} from "../model/arrange";
import type { ProfileDataSummary } from "../model/types";

/**
 * The list of profiles, sorted and grouped. A list loaded to its end is
 * arranged here at once. One with more pages is asked of the api anew, as a
 * part of it cannot show what comes first: also when it was arranged while a
 * search had found all of its few, and the search is gone.
 */
export function useArrangedProfiles({
  employeeId,
  search,
  waiting = false,
}: {
  /** Only the profiles of this employee of the company. */
  employeeId?: string;
  /** Only those whose title, project or employee has this text. */
  search?: string;
  /** It is not known yet what to ask for. */
  waiting?: boolean;
} = {}) {
  const [arrangement, setArrangement] = useState(() => preferenceOf("profileList"));
  const [initial] = useState(arrangement);
  /** What the api was asked for. */
  const [asked, setAsked] = useState(arrangement);

  const fetchPage = useMemo<FetchPage<ProfileDataSummary> | undefined>(
    () => waiting ? undefined : (cursor, signal) =>
      ProfileDataService.profileDataControllerFindPage(
        undefined,
        cursor,
        search || undefined,
        asked.sort,
        asked.group,
        employeeId,
        undefined,
        undefined,
        signal,
      ),
    [asked, employeeId, search, waiting],
  );
  const list = useInfiniteList(["profiles", { ...asked, employeeId, search }], fetchPage);
  const complete = list.items !== undefined && !list.hasMore;
  if (!complete && asked !== arrangement) setAsked(arrangement);

  // A page in the api's order stays in it; a renamed or copied profile moves
  const items = useMemo(
    () => list.items && arrangeProfiles(list.items, arrangement),
    [list.items, arrangement],
  );

  const { loadUntil: loadRaw } = list;
  /** As that of the list, with the items as they are shown. */
  const loadUntil = useCallback(
    async (enough: (items: ProfileDataSummary[]) => boolean) => {
      const loaded = await loadRaw((all) => enough(arrangeProfiles(all, arrangement)));
      return typeof loaded === "string" ? loaded : arrangeProfiles(loaded, arrangement);
    },
    [loadRaw, arrangement],
  );

  const arrange = (next: Arrangement) => {
    setArrangement(next);
    setPreference("profileList", next);
  };

  return {
    list: { ...list, items, loadUntil },
    arrangement,
    arrange,
    /** Whether the api was asked for another arrangement than at first. */
    rearranged: asked !== initial,
  };
}
