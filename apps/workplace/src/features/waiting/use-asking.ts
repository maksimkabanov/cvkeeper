import { useEffect, useRef } from "react";

/**
 * Calls `ask` every `everyMs` while the tab is in sight, and at once when it comes back into sight. Returns what stops it.
 * Not for a print or a shared page: their place in the queue is lost when nobody asks.
 */
export function askWhileVisible(ask: () => Promise<unknown>, everyMs: number): () => void {
  const askIfVisible = () => {
    // Without an answer the next one tells
    if (document.visibilityState === "visible") ask().catch(() => undefined);
  };
  const timer = setInterval(askIfVisible, everyMs);
  document.addEventListener("visibilitychange", askIfVisible);
  return () => {
    clearInterval(timer);
    document.removeEventListener("visibilitychange", askIfVisible);
  };
}

/** Asks the api again and again while `active`, see `askWhileVisible`. */
export function useAsking(active: boolean, ask: () => Promise<unknown>, everyMs: number) {
  const latest = useRef(ask);
  useEffect(() => {
    latest.current = ask;
  });
  useEffect(() => (active ? askWhileVisible(() => latest.current(), everyMs) : undefined), [active, everyMs]);
}
