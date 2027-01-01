import { useCallback, useEffect, useMemo, useRef, type ReactNode } from "react";
import { queryOptions, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocation } from "react-router";
import { WaitingResultsService } from "@repo/api-client";
import { markProfile } from "../profile-data/mark-profile";
import { fetchAnew, putQueryData } from "../queries/query-changes";
import { isActive } from "../waiting/use-wait-notice";
import type { Results } from "./model/results";
import { WaitingResultsContext } from "./waiting-results-context";

const POLL_MS = 5_000;

const resultsQuery = queryOptions({
  queryKey: ["waiting-results"],
  queryFn: (): Promise<Results> => WaitingResultsService.waitingResultsControllerFind(),
});

const goesOn = (results: Results | undefined) =>
  results !== undefined &&
  (isActive(results.import) || isActive(results.pick) || results.tailorings.some(isActive) || results.letters?.some(isActive) || (results.uploads?.reading ?? 0) > 0);

/**
 * What the api does for the user, or has done and keeps for them. Asked for with every page, as what is sent from one
 * is looked for on the next, and again and again only while something goes on.
 */
export function WaitingResultsProvider({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const client = useQueryClient();
  const { data: results, refetch } = useQuery({
    ...resultsQuery,
    refetchInterval: ({ state }) => (goesOn(state.data) ? POLL_MS : false),
    refetchOnWindowFocus: ({ state }) => (goesOn(state.data) ? "always" : false),
  });

  const load = useCallback(async () => {
    // Without an answer the next one tells
    await fetchAnew(client, resultsQuery).catch(() => undefined);
  }, [client]);
  useEffect(() => void refetch(), [refetch, pathname]);

  /** The requests for edits that went on in the last answer. */
  const going = useRef(new Set<string>());
  useEffect(() => {
    if (!results) return;
    for (const { id, status, profile } of results.tailorings) {
      // The list of profiles may have been loaded before
      if (status === "DONE" && going.current.has(id)) markProfile(client, profile.id, { editsReady: true });
    }
    going.current = new Set(results.tailorings.filter(isActive).map(({ id }) => id));
  }, [client, results]);

  const see = useCallback(
    (ids: string[]) => {
      const unseen = ({ id }: { id: string }) => !ids.includes(id);
      putQueryData<Results>(
        client,
        resultsQuery.queryKey,
        (current) =>
          current && {
            ...current,
            pick: current.pick && unseen(current.pick) ? current.pick : undefined,
            tailorings: current.tailorings.filter(unseen),
            letters: current.letters?.filter(unseen),
          },
      );
      // Not marked, they are only told about once more
      void WaitingResultsService.waitingResultsControllerSee({ ids })
        .catch(() => undefined)
        .then(load);
    },
    [client, load],
  );

  const value = useMemo(() => ({ results, see, reload: load }), [results, see, load]);
  return <WaitingResultsContext.Provider value={value}>{children}</WaitingResultsContext.Provider>;
}
