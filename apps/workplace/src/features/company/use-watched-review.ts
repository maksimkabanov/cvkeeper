import { useEffect, useRef } from "react";

const EVERY_MS = 20_000;

/** Asks `check` again and again while `active`, so that the employee sees a review begin and end without a reload. */
export function useWatchedReview(active: boolean, check: () => Promise<void>) {
  const latest = useRef(check);
  useEffect(() => {
    latest.current = check;
  });
  useEffect(() => {
    if (!active) return;
    const ask = () => {
      // Without an answer the next one tells
      if (!document.hidden) latest.current().catch(() => undefined);
    };
    const timer = window.setInterval(ask, EVERY_MS);
    document.addEventListener("visibilitychange", ask);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", ask);
    };
  }, [active]);
}
