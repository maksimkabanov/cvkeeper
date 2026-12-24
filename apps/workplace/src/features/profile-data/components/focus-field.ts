import { pathKey, type Path } from "../model/types";
import { TEXT_INPUTS } from "./first-input";

/** Marks the element of a field, for `focusField`. A list of tags stands for each of its tags too. */
export const fieldMark = (path: Path) => ({ "data-field": pathKey(path) });
export const tagsMark = (path: Path) => ({ ...fieldMark(path), "data-tags": pathKey(path) });

/** Puts the cursor into the field at `path`; `false` while it is not on the screen, as in a folded card. */
export function focusField(root: HTMLElement | null, path: Path): boolean {
  const field =
    root?.querySelector<HTMLElement>(`[data-field="${pathKey(path)}"]`) ??
    root?.querySelector<HTMLElement>(`[data-tags="${pathKey(path.slice(0, -1))}"]`);
  if (!field?.offsetParent) return false;
  field.scrollIntoView({ block: "center" });
  field.querySelector<HTMLElement>(TEXT_INPUTS)?.focus({ preventScroll: true });
  return true;
}
