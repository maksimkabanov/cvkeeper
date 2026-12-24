import { useEffect } from "react";
import { dropDraft, keepDraft, type Draft } from "./model/draft";

/** Writing a resume with a photo takes a while: not at every key. */
const KEEP_DELAY_MS = 1_000;

/**
 * Keeps the unsaved changes of the open profile for a reload. They go when
 * there are none (`null`): saved or undone. They also go with the editor: the
 * user has agreed to lose them, has signed out, or they broke the page and
 * would break it again. `undefined` until the profile is loaded.
 */
export function useDraft(changes: Draft | null | undefined): void {
  const loaded = changes !== undefined;
  useEffect(() => (loaded ? dropDraft : undefined), [loaded]);

  useEffect(() => {
    if (changes === undefined) return;
    if (changes === null) return dropDraft();
    const keep = () => keepDraft(changes);
    const timer = setTimeout(keep, KEEP_DELAY_MS);
    // The last moment before a reload, or before a phone puts the tab away
    const onHide = () => {
      if (document.visibilityState === "hidden") keep();
    };
    window.addEventListener("pagehide", keep);
    document.addEventListener("visibilitychange", onHide);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("pagehide", keep);
      document.removeEventListener("visibilitychange", onHide);
    };
  }, [changes]);
}
