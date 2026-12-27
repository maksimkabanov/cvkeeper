import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useLocation } from "react-router-dom";
import { WaitingResultsService } from "@repo/api-client";
import { useAsking } from "../waiting/use-asking";
import { isActive } from "../waiting/use-wait-notice";
import type { Results } from "./model/results";
import { WaitingResultsContext } from "./waiting-results-context";

const POLL_MS = 5_000;

/**
 * What the api does for the user, or has done and keeps for them. Asked for with every page, as what is sent from one
 * is looked for on the next, and again and again only while something goes on.
 */
export function WaitingResultsProvider({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const [results, setResults] = useState<Results>();
  /** An answer from before a later request is out of date. */
  const latest = useRef(0);

  const load = useCallback(async () => {
    const request = ++latest.current;
    // Without an answer the next one tells
    const loaded = await WaitingResultsService.waitingResultsControllerFind().catch(() => undefined);
    if (loaded && request === latest.current) setResults(loaded);
  }, []);

  useEffect(() => void load(), [load, pathname]);

  const goesOn =
    results !== undefined &&
    (isActive(results.import) || results.tailorings.some(isActive) || results.letters?.some(isActive) || (results.uploads?.reading ?? 0) > 0);
  useAsking(goesOn, load, POLL_MS);

  const see = useCallback(
    (ids: string[]) => {
      latest.current++;
      const unseen = ({ id }: { id: string }) => !ids.includes(id);
      setResults(
        (current) =>
          current && {
            ...current,
            tailorings: current.tailorings.filter(unseen),
            letters: current.letters?.filter(unseen),
          },
      );
      // Not marked, they are only told about once more
      void WaitingResultsService.waitingResultsControllerSee({ ids })
        .catch(() => undefined)
        .then(load);
    },
    [load],
  );

  const value = useMemo(() => ({ results, see, reload: load }), [results, see, load]);
  return <WaitingResultsContext.Provider value={value}>{children}</WaitingResultsContext.Provider>;
}
