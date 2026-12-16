import { useEffect, useRef } from "react";
import { useBlocker } from "react-router-dom";
import { useTranslation } from "@repo/i18n";
import { askToLeave, holdUnsaved } from "./ask-to-leave";

/**
 * Asks before a page with unsaved changes is left: by a link, "back" of the
 * browser, closing the tab, a reload or signing out (see `mayLeave`). A change
 * of the query alone (section, print dialog) stays on the page and is free.
 */
export function useUnsavedChanges(dirty: boolean) {
  const { t } = useTranslation();
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      dirty && currentLocation.pathname !== nextLocation.pathname,
  );
  // Another navigation while the question is open replaces the blocked one:
  // the answer then goes to the latest.
  const latest = useRef({ blocker, t });
  useEffect(() => {
    latest.current = { blocker, t };
  });

  const blocked = blocker.state === "blocked";
  useEffect(() => {
    if (!blocked) return;
    void askToLeave(latest.current.t).then((leave) => {
      const { blocker: current } = latest.current;
      if (current.state !== "blocked") return;
      if (leave) current.proceed();
      else current.reset();
    });
  }, [blocked]);

  useEffect(() => {
    if (!dirty) return;
    const release = holdUnsaved();
    const onBeforeUnload = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => {
      release();
      window.removeEventListener("beforeunload", onBeforeUnload);
    };
  }, [dirty]);
}
