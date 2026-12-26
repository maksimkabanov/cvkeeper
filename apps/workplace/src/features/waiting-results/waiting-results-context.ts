import { createContext, useContext, useEffect } from "react";
import type { Results } from "./model/results";

export type WaitingResultsValue = {
  /** Undefined until the api answers. */
  results: Results | undefined;
  /** The user sees how these requests for edits ended: tell no more about them. */
  see: (ids: string[]) => void;
  /** Asks again, for a page that has changed what waits. */
  reload: () => Promise<void>;
};

export const WaitingResultsContext = createContext<WaitingResultsValue>({ results: undefined, see: () => {}, reload: () => Promise.resolve() });

export const useWaitingResults = () => useContext(WaitingResultsContext);

/** For a page that shows how requests for edits ended. */
export function useSeen(ids: string[]) {
  const { see } = useWaitingResults();
  const shown = ids.join(" ");
  useEffect(() => {
    if (shown) see(shown.split(" "));
  }, [shown, see]);
}
