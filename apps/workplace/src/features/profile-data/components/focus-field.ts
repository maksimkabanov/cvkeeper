import { pathKey, type Path } from "../model/types";
import { TEXT_INPUTS } from "./first-input";

/** Marks the element of a field, for `focusField`. A list of tags stands for each of its tags too. */
export const fieldMark = (path: Path) => ({ "data-field": pathKey(path) });
export const tagsMark = (path: Path) => ({ ...fieldMark(path), "data-tags": pathKey(path) });

/**
 * Whether a card around the field is still opening: with two, one in the other, both grow at once. Until it has opened,
 * `Collapse` gives it a height and cuts off the rest. Its animations do not tell: between the end of one and the next, to
 * the height its content has got meanwhile, there is none.
 */
function isOpening(field: HTMLElement): boolean {
  for (let around = field.parentElement; around; around = around.parentElement) {
    if (around.style.height && around.style.overflow === "hidden") return true;
  }
  return false;
}

/**
 * Puts the cursor into the field at `path`; `false` while it is not on the screen, as in a folded card, or not in its
 * place yet: the card that ends opening last asks again.
 */
export function focusField(root: HTMLElement | null, path: Path): boolean {
  const field =
    root?.querySelector<HTMLElement>(`[data-field="${pathKey(path)}"]`) ??
    root?.querySelector<HTMLElement>(`[data-tags="${pathKey(path.slice(0, -1))}"]`);
  if (!field?.offsetParent || isOpening(field)) return false;
  field.scrollIntoView({ block: "center" });
  field.querySelector<HTMLElement>(TEXT_INPUTS)?.focus({ preventScroll: true });
  return true;
}
