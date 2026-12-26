import { statusOf } from "../profile-data/api";

/** Well within the few minutes the api holds it for. */
const RENEW_MS = 2 * 60 * 1000;
/** A page nobody touches for this long is forgotten: it lets the employee go on. */
const IDLE_MS = 10 * 60 * 1000;

const TOUCHES = ["pointerdown", "pointermove", "keydown", "wheel", "touchstart"] as const;

/** One after another, so that leaving a page never undoes the hold of the next one. */
let last: Promise<unknown> = Promise.resolve();
const inTurn = (request: () => Promise<unknown>) => (last = last.then(request, request));

/** Asks the api to let the employee go on; without an answer the hold ends by itself. */
export const letGo = (stop: () => Promise<unknown>) => void inTurn(() => stop().catch(() => undefined));

/** Holds a text while somebody reads it: asks `start` now and again. Returns what ends the asking. */
export function keepHeld(start: () => Promise<unknown>, onOutdated: () => void): () => void {
  let current = true;
  let touchedAt = Date.now();
  let askedAt = 0;
  const ask = () => {
    askedAt = Date.now();
    void inTurn(async () => {
      if (!current) return;
      try {
        await start();
      } catch (error) {
        // Without an answer the decision itself still refuses
        if (current && statusOf(error) === 409) onOutdated();
      }
    });
  };
  const renew = () => {
    const now = Date.now();
    if (document.hidden || now - askedAt < RENEW_MS || now - touchedAt > IDLE_MS) return;
    ask();
  };
  const touched = () => {
    touchedAt = Date.now();
    renew();
  };
  ask();
  const timer = setInterval(renew, RENEW_MS / 4);
  document.addEventListener("visibilitychange", touched);
  for (const name of TOUCHES) window.addEventListener(name, touched, { passive: true });
  return () => {
    current = false;
    clearInterval(timer);
    document.removeEventListener("visibilitychange", touched);
    for (const name of TOUCHES) window.removeEventListener(name, touched);
  };
}
