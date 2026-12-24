/** Where an element is inside the preview, in pixels from its top left corner. */
export type Box = { left: number; top: number; width: number; height: number };

/** An element of the page with the data it shows (`EditMark` of the paginator). */
export type Mark = Box & {
  /** Path of a section, an entry or an item of a list, e.g. `work[0]`. */
  path: string;
  /** The fields of the entry the element shows; empty when it stands for all of it. */
  fields: string[];
};

/** Far more than a resume at its limits needs. */
const MAX_MARKS = 20_000;

const isBox = (value: Record<string, unknown>) =>
  [value.left, value.top, value.width, value.height].every(Number.isFinite);

/** Marks of a message of the preview. The page is not trusted: anything else is left out. */
export function parseMarks(value: unknown): Mark[] {
  if (!Array.isArray(value)) return [];
  return value.slice(0, MAX_MARKS).flatMap((item: unknown) => {
    if (typeof item !== "object" || item === null) return [];
    const mark = item as Record<string, unknown>;
    if (typeof mark.path !== "string" || !Array.isArray(mark.fields) || !isBox(mark)) return [];
    return [
      {
        path: mark.path,
        fields: mark.fields.filter((field) => typeof field === "string"),
        left: mark.left as number,
        top: mark.top as number,
        width: mark.width as number,
        height: mark.height as number,
      },
    ];
  });
}

/**
 * The innermost mark at a point: marks come in document order, so the last
 * one around it. An innermost mark that `accepts` refuses gives way to the one around it.
 */
export function markAt(
  marks: readonly Mark[],
  x: number,
  y: number,
  accepts: (mark: Mark) => boolean = () => true,
): Mark | undefined {
  for (let index = marks.length - 1; index >= 0; index -= 1) {
    const mark = marks[index];
    if (
      x >= mark.left &&
      x <= mark.left + mark.width &&
      y >= mark.top &&
      y <= mark.top + mark.height &&
      accepts(mark)
    ) {
      return mark;
    }
  }
  return undefined;
}

/** What a finger hits for sure: a line of a page scaled down to a phone is about 8px high. */
const FINGER = 36;

/** How far outside of a box a point is; 0 inside. */
const distanceTo = ({ left, top, width, height }: Box, x: number, y: number) =>
  Math.hypot(Math.max(left - x, 0, x - left - width), Math.max(top - y, 0, y - top - height));

/**
 * The mark a finger means. One that is low, like a date or a tag, takes the taps just beside it too, also from a
 * paragraph or an entry around it: these are large enough to be hit elsewhere.
 */
export function markNear(
  marks: readonly Mark[],
  x: number,
  y: number,
  accepts: (mark: Mark) => boolean = () => true,
): Mark | undefined {
  const exact = markAt(marks, x, y, accepts);
  // A text or an item of a list, and not all of an entry
  const isSmall = (mark: Mark) =>
    mark.height < FINGER && (mark.fields.length > 0 || /\.\w+\[\d+\]$/.test(mark.path));
  if (exact && isSmall(exact)) return exact;

  let nearest: Mark | undefined;
  let least = Infinity;
  for (const mark of marks) {
    if (!isSmall(mark)) continue;
    const distance = distanceTo(mark, x, y);
    if (distance <= (FINGER - mark.height) / 2 && distance < least && accepts(mark)) {
      [nearest, least] = [mark, distance];
    }
  }
  return nearest ?? exact;
}

/**
 * The same element after the page was laid out again: of the parts of one split
 * between pages, the one nearest to where it was.
 */
export function sameMark(marks: readonly Mark[], former: Mark): Mark | undefined {
  const fields = former.fields.join(" ");
  let nearest: Mark | undefined;
  for (const mark of marks) {
    if (mark.path !== former.path || mark.fields.join(" ") !== fields) continue;
    if (!nearest || Math.abs(mark.top - former.top) < Math.abs(nearest.top - former.top)) {
      nearest = mark;
    }
  }
  return nearest;
}
