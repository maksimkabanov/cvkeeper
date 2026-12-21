/** An element that shows some data of the resume, and where it is in the window. */
export interface EditMark {
  /** `data-edit`: the path of the data, e.g. `work[0]`. */
  path: string;
  /** `data-edit-fields`: the fields of it the element shows, if it shows only some. */
  fields: string[];
  left: number;
  top: number;
  width: number;
  height: number;
}

/**
 * The marked elements of the laid out pages in document order, so of several
 * around a point the last one is the innermost. An element split between
 * pages is there once for each part.
 *
 * Under CSS `zoom` older browsers measure elements as if there were none.
 * A `page` as wide on screen as in its layout, though scaled, tells them apart.
 */
export function editMarks(page: HTMLElement, scale: number): EditMark[] {
  const measured = page.getBoundingClientRect().width / page.offsetWidth;
  const factor = Math.abs(measured - scale) < Math.abs(measured - 1) ? 1 : scale;
  return Array.from(
    document.querySelectorAll<HTMLElement>(".pg-pages [data-edit]"),
    (element) => {
      const rect = element.getBoundingClientRect();
      return {
        path: element.dataset.edit ?? "",
        fields: element.dataset.editFields?.split(" ") ?? [],
        left: rect.left * factor + window.scrollX,
        top: rect.top * factor + window.scrollY,
        width: rect.width * factor,
        height: rect.height * factor,
      };
    },
  );
}
