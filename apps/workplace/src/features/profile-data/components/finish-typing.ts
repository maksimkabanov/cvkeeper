import { flushSync } from "react-dom";

/**
 * Makes the focused field put what was typed into the document: a tag, a date are finished when the field
 * loses the focus. Returns the field, to give the focus back.
 */
export function finishTyping(): HTMLElement | undefined {
  const field = document.activeElement;
  if (!(field instanceof HTMLElement) || !field.matches("input, textarea")) return undefined;
  flushSync(() => field.blur());
  return field;
}
