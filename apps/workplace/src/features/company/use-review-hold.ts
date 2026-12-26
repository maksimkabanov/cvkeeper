import { useEffect, useRef } from "react";
import { keepHeld, letGo } from "./review-hold";

/**
 * Keeps the employee from changing `version` while a manager has it on the screen. `start` and `stop` ask the api;
 * `onOutdated` when it is not what is on the screen any more.
 */
export function useReviewHold(
  version: string | undefined,
  hold: { start: (updatedAt: string) => Promise<unknown>; stop: () => Promise<unknown>; onOutdated: () => void },
) {
  const latest = useRef(hold);
  useEffect(() => {
    latest.current = hold;
  });

  useEffect(() => {
    if (version === undefined) return;
    return keepHeld(
      () => latest.current.start(version),
      () => latest.current.onOutdated(),
    );
  }, [version]);

  useEffect(() => () => letGo(() => latest.current.stop()), []);
}
