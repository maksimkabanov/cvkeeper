import { useEffect, useRef } from "react";
import type { LaidOutPage } from "../../resumes/components/resume-preview";
import type { Mark } from "../model/marks";
import { toolbarHeight } from "../toolbar-height";

/** Something of the page the keyboard gets to. */
export type Stop = {
  /** The path of an entry, or a name of a section. */
  key: string;
  label: string;
  mark: Mark;
};

/** The list of an entry: `work` of `work[2]`. */
const listOf = (key: string) => key.replace(/\[\d+\]$/, "");

/**
 * The entries and sections of the page for the keyboard and screen readers: a button over each, unseen until it has the focus.
 * The mouse goes through them to the page. After a form that was opened from the keyboard the focus comes back to its
 * entry, or to one beside it when the entry is gone.
 */
export function EntryStops({
  page,
  stops,
  open,
  onOpen,
}: {
  page: LaidOutPage;
  stops: Stop[];
  /** The key of what has its form open. */
  open: string | undefined;
  onOpen: (stop: Stop) => void;
}) {
  const buttons = useRef(new Map<string, HTMLButtonElement>());
  /** The entry that has the focus, or gets it once the form is closed and the page shows it. */
  const wanted = useRef<string>(undefined);
  const byKeyboard = useRef(false);

  useEffect(() => {
    const onKey = () => {
      byKeyboard.current = true;
    };
    const onPointer = () => {
      byKeyboard.current = false;
      wanted.current = undefined;
    };
    window.addEventListener("keydown", onKey, true);
    window.addEventListener("pointerdown", onPointer, true);
    return () => {
      window.removeEventListener("keydown", onKey, true);
      window.removeEventListener("pointerdown", onPointer, true);
    };
  }, []);

  useEffect(() => {
    if (open !== undefined) {
      if (byKeyboard.current) wanted.current = open;
      return;
    }
    const lost = document.activeElement === null || document.activeElement === document.body;
    if (wanted.current === undefined || !lost) return;
    const { current: goal } = wanted;
    const beside = [...buttons.current.keys()].filter((key) => listOf(key) === listOf(goal)).pop();
    const button = buttons.current.get(goal) ?? buttons.current.get(beside ?? "basics");
    button?.focus();
    // The page may show a new entry only when it is laid out again
    wanted.current = goal;
  }, [open, page.version]);

  return stops.map((stop) => (
    <button
      key={stop.key}
      ref={(button) => {
        if (button) buttons.current.set(stop.key, button);
        else buttons.current.delete(stop.key);
      }}
      type="button"
      aria-haspopup="dialog"
      aria-label={stop.label}
      className="pointer-events-none absolute rounded-sm outline-primary focus-visible:outline-2 focus-visible:outline-offset-2"
      style={{ left: stop.mark.left, top: stop.mark.top, width: stop.mark.width, height: stop.mark.height }}
      onFocus={(event) => {
        wanted.current = stop.key;
        // The toolbar sticks to the top and would cover it
        const hidden = toolbarHeight() - event.currentTarget.getBoundingClientRect().top;
        if (hidden > 0) window.scrollBy({ top: -hidden });
      }}
      onBlur={() => {
        // While a form is open it is where the focus goes back to
        if (open === undefined) wanted.current = undefined;
      }}
      // Never of the mouse; a screen reader clicks without a key we would see
      onClick={() => {
        byKeyboard.current = true;
        onOpen(stop);
      }}
    />
  ));
}
