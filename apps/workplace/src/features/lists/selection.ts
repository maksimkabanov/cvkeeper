export type Selected = ReadonlySet<string>;

export const NONE_SELECTED: Selected = new Set();

/** Selects the given items too, or leaves them out. */
export function withItems(selected: Selected, ids: string[], on: boolean): Selected {
  const next = new Set(selected);
  for (const id of ids) {
    if (on) next.add(id);
    else next.delete(id);
  }
  return next;
}

/** How the box over several items looks. Not ticked while some of them are not loaded: they are not selected. */
export function boxOver(selected: Selected, ids: string[], complete = true) {
  const count = ids.filter((id) => selected.has(id)).length;
  const checked = complete && count > 0 && count === ids.length;
  return { checked, indeterminate: count > 0 && !checked };
}

/** How many of the selected a search or a filter hides now. */
export function hiddenOf(selected: Selected, shown: string[]): number {
  return selected.size - shown.filter((id) => selected.has(id)).length;
}

/** What "select all" adds where only so many may be selected, and whether that is all of the found ones. */
export function addable(selected: Selected, found: string[], max: number, complete = true) {
  const others = found.filter((id) => !selected.has(id));
  const ids = others.slice(0, Math.max(0, max - selected.size));
  return { ids, all: complete && ids.length === others.length };
}
