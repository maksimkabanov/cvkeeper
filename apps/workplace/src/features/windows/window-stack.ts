/** The open windows, the last opened one on top. */
export class WindowStack {
  private readonly open: { close: () => void }[] = [];

  /** Puts a window on top; returns how to take it away. */
  add(close: () => void): () => void {
    const added = { close };
    this.open.push(added);
    return () => {
      const index = this.open.indexOf(added);
      if (index >= 0) this.open.splice(index, 1);
    };
  }

  /** Asks the window on top to close, and no other. */
  closeTop() {
    this.open[this.open.length - 1]?.close();
  }
}

/** On the windows of `modals`, which close by themselves. */
export const CLOSES_ITSELF = "data-closes-itself";

/** Whether something inside of the window takes this Escape: an open menu, a dragged row, a word being composed. */
export function isTaken(event: KeyboardEvent): boolean {
  if (event.isComposing) return true;
  const [target, ...around] = event.composedPath().filter((node) => "getAttribute" in node) as Element[];
  if (!target) return false;
  if (target.getAttribute("data-mantine-stop-propagation") === "true") return true;
  // The nearest one decides: a menu inside of a window, or a window opened from a menu
  const nearest = [target, ...around].find(
    (node) =>
      node.getAttribute("data-mantine-escape-popover") !== null ||
      node.getAttribute("aria-modal") === "true",
  );
  if (!nearest) return false;
  if (nearest.getAttribute("data-mantine-escape-popover") !== null) return true;
  return around.some((node) => node.getAttribute(CLOSES_ITSELF) !== null);
}
