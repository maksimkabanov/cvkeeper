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
