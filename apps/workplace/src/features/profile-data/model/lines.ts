/** A list marker at the start of a line: `•`, `-`, `*`, `–`, `—`, `▪`, `1.`, `1)`. */
const MARKER = /^\s*(?:[•●▪◦‣∙·*–—-]|\d{1,2}[.)])\s+/;

/**
 * Splits pasted text into list items, such as highlights, dropping the
 * list markers. When some lines start with a marker, the lines without one
 * continue the item before them: text copied from a PDF breaks long items
 * into several lines. Otherwise every non-empty line is an item.
 */
export function splitListItems(text: string): string[] {
  const lines = text
    .split(/\r\n|\r|\n|\u2028/)
    .map((line) => line.trim())
    .filter(Boolean);
  const marked = lines.some((line) => MARKER.test(line));
  if (!marked) return lines;

  const items: string[] = [];
  for (const line of lines) {
    if (MARKER.test(line) || items.length === 0) {
      items.push(line.replace(MARKER, "").trim());
    } else {
      items[items.length - 1] += ` ${line}`;
    }
  }
  return items.filter(Boolean);
}
