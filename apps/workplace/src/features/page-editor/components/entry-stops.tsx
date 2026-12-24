import { useEffect, useRef } from "react";
import { useProfileT } from "../../profile-data/i18n";
import type { LaidOutPage } from "../../resumes/components/resume-preview";
import { entryPathOf } from "../../profile-data/model/entries";
import { parsePath, pathKey } from "../../profile-data/model/types";
import type { Editing } from "../model/editing";
import type { Mark } from "../model/marks";
import { toolbarHeight } from "../toolbar-height";
import { useFormName } from "./use-form-name";

/** The list of an entry: `work` of `work[2]`. */
const listOf = (path: string) => path.replace(/\[\d+\]$/, "");

/**
 * The entries of the page for the keyboard and screen readers: a button over each, unseen until it has the focus.
 * The mouse goes through them to the page. After a form that was opened from the keyboard the focus comes back to its
 * entry, or to one beside it when the entry is gone.
 */
export function EntryStops({
  page,
  entries,
  editing,
  onEdit,
}: {
  page: LaidOutPage;
  entries: Mark[];
  editing: Editing | undefined;
  onEdit: (mark: Mark) => void;
}) {
  const { tr } = useProfileT();
  const nameOf = useFormName();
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

  const path = editing && pathKey(entryPathOf(parsePath(editing.path)));
  useEffect(() => {
    if (path !== undefined) {
      if (byKeyboard.current) wanted.current = path;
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
  }, [path, page.version]);

  return entries.map((mark) => (
    <button
      key={mark.path}
      ref={(button) => {
        if (button) buttons.current.set(mark.path, button);
        else buttons.current.delete(mark.path);
      }}
      type="button"
      aria-haspopup="dialog"
      aria-label={tr("profileEditor.page.edit", { name: nameOf(mark) })}
      className="pointer-events-none absolute rounded-sm outline-primary focus-visible:outline-2 focus-visible:outline-offset-2"
      style={{ left: mark.left, top: mark.top, width: mark.width, height: mark.height }}
      onFocus={(event) => {
        wanted.current = mark.path;
        // The toolbar sticks to the top and would cover it
        const hidden = toolbarHeight() - event.currentTarget.getBoundingClientRect().top;
        if (hidden > 0) window.scrollBy({ top: -hidden });
      }}
      onBlur={() => {
        // While a form is open it is where the focus goes back to
        if (path === undefined) wanted.current = undefined;
      }}
      // Never of the mouse; a screen reader clicks without a key we would see
      onClick={() => {
        byKeyboard.current = true;
        onEdit(mark);
      }}
    />
  ));
}
