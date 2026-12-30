import { indexesOf, placeOf } from "../../profile-data/model/entries";
import { parsePath, pathKey, type JsonResume } from "../../profile-data/model/types";
import type { ResumeSection } from "../../resumes/model/settings";
import { sectionOfMark, sectionsOf } from "./headings";
import type { Box, Mark } from "./marks";

/** Something of a list on the page: an entry by its path, a section by `sectionKey`. */
export type DropItem = {
  key: string;
  /** Where it is: an item split between pages has several. */
  parts: Box[];
};

export type Drop = {
  /** The item whose place it takes. */
  onto: string;
  /** Where it goes in: a line across the list, or an upright one between items in a row. */
  line: Box;
};

/** Up to this far from each other two items have one line in the middle between them. */
const GAP = 48;

export const sectionKey = (section: ResumeSection) => `#${section}`;

export const sectionOfKey = (key: string): ResumeSection | undefined =>
  key.startsWith("#") ? (key.slice(1) as ResumeSection) : undefined;

/** What the item `key` can be put among, in the order of the page: a project only among those of its company. */
export function dropItems(marks: readonly Mark[], content: JsonResume, key: string): DropItem[] {
  if (sectionOfKey(key)) {
    return sectionsOf(marks).map((section) => ({
      key: sectionKey(section),
      parts: marks.filter((mark) =>
        section === "summary"
          ? sectionOfMark(mark) === section
          : mark.path === section && mark.fields.length === 0,
      ),
    }));
  }
  const place = placeOf(content, parsePath(key));
  if (!place) return [];
  return indexesOf(content, place.list)
    .map((index) => pathKey([...place.list.path, index]))
    .map((path) => ({
      key: path,
      parts: marks.filter((mark) => mark.path === path && mark.fields.length === 0),
    }))
    .filter(({ parts }) => parts.length > 0);
}

const bottomOf = ({ top, height }: Box) => top + height;

/** Whether two items stand in a row, as tags do. */
const inRow = (a: Box, b: Box) =>
  Math.min(bottomOf(a), bottomOf(b)) - Math.max(a.top, b.top) > Math.min(a.height, b.height) / 2;

/** The place between items nearest to a point, counted from 0, and its line. */
function placeAt(items: readonly DropItem[], x: number, y: number): { place: number; line: Box } | undefined {
  const row = items.some((item, index) => index > 0 && inRow(items[index - 1].parts.at(-1)!, item.parts[0]));
  let nearest: { place: number; line: Box } | undefined;
  let least = Infinity;
  const offer = (distance: number, place: number, line: Box) => {
    if (distance < least) [least, nearest] = [distance, { place, line }];
  };

  items.forEach(({ parts }, index) => {
    const [first, last] = [parts[0], parts.at(-1)!];
    if (row) {
      for (const part of parts) {
        const { left, top, width, height } = part;
        const distance = Math.hypot(
          Math.max(left - x, 0, x - left - width),
          // Another line of tags is farther than any place in this one
          10 * Math.max(top - y, 0, y - bottomOf(part)),
        );
        const after = x > left + width / 2;
        offer(distance, index + Number(after), { left: after ? left + width : left, top, width: 0, height });
      }
      return;
    }
    const above = items[index - 1]?.parts.at(-1);
    const below = items[index + 1]?.parts[0];
    const isNear = (upper: Box | undefined, lower: Box | undefined) =>
      upper !== undefined && lower !== undefined && Math.abs(lower.top - bottomOf(upper)) < GAP;
    const before = isNear(above, first) ? (bottomOf(above!) + first.top) / 2 : first.top;
    const after = isNear(last, below) ? (bottomOf(last) + below!.top) / 2 : bottomOf(last);
    offer(Math.abs(y - before), index, { left: first.left, top: before, width: first.width, height: 0 });
    offer(Math.abs(y - after), index + 1, { left: last.left, top: after, width: last.width, height: 0 });
  });
  return nearest;
}

/** Where the item `key` goes when it is let go at a point; `undefined` when it stays where it is. */
export function dropAt(items: readonly DropItem[], key: string, x: number, y: number): Drop | undefined {
  const from = items.findIndex((item) => item.key === key);
  const found = placeAt(items, x, y);
  if (from < 0 || !found) return undefined;
  const { place, line } = found;
  if (place === from || place === from + 1) return undefined;
  return { onto: items[place > from ? place - 1 : place].key, line };
}

/** By how many places an entry moves to take the place of another one, blank ones the page does not show included. */
export function stepsOnto(content: JsonResume, key: string, onto: string): number {
  const [from, to] = [key, onto].map((path) => placeOf(content, parsePath(path)));
  if (!from || !to) return 0;
  const indexes = indexesOf(content, from.list);
  const [start, end] = [indexes.indexOf(from.index), indexes.indexOf(to.index)];
  return start < 0 || end < 0 ? 0 : end - start;
}
