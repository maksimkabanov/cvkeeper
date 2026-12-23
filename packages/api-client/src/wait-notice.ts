/** A wait shorter than this shows only the usual loading text. */
const SHORT_WAIT_SECONDS = 10;

/** And so do the first seconds of a longer one. */
const QUIET_SECONDS = 3;

/**
 * What a person who waits for a turn is told: about how many minutes are left,
 * 0 for less than one. `undefined` while the usual loading text is enough.
 */
export type WaitNotice = number | undefined;

/**
 * The notice after another answer of the api. Once shown it stays until the
 * end, and its time never grows, whatever the new estimate says.
 */
export function nextNotice(
  shown: WaitNotice,
  { waited, left }: { waited: number; left: number },
): WaitNotice {
  if (shown === undefined && (waited < QUIET_SECONDS || waited + left <= SHORT_WAIT_SECONDS)) {
    return undefined;
  }
  const minutes = left < 60 ? 0 : Math.ceil(left / 60);
  return Math.min(shown ?? minutes, minutes);
}
