import { parsePath } from "../../profile-data/model/types";
import { RESUME_SECTIONS, type ResumeSection } from "../../resumes/model/settings";
import type { Mark } from "./marks";

/** Names the heading of a section among the fields of a mark: no entry has such a field. */
const HEADING = "#heading";

const isSectionName = (path: string): path is ResumeSection =>
  path !== "summary" && (RESUME_SECTIONS as readonly string[]).includes(path);

/** The section a mark stands for as a whole: a heading of `headingsOf`, or the summary, which has no entries. */
export function sectionOfMark({ path, fields }: Pick<Mark, "path" | "fields">): ResumeSection | undefined {
  if (fields.length !== 1) return undefined;
  if (path === "basics" && fields[0] === "summary") return "summary";
  return fields[0] === HEADING && isSectionName(path) ? path : undefined;
}

/**
 * The headings of the sections, which the page does not mark: what is above the first entry of each. A section that goes
 * on on the next page has one only where it begins.
 */
export function headingsOf(marks: readonly Mark[]): Mark[] {
  const headings = new Map<string, Mark>();
  marks.forEach((mark, index) => {
    const { path, fields, top, height } = mark;
    if (fields.length > 0 || !isSectionName(path) || headings.has(path)) return;
    // Marks come in document order, so the next one is the first entry
    const first = marks[index + 1];
    const end = first && parsePath(first.path)[0] === path ? first.top : top + height;
    headings.set(path, { ...mark, fields: [HEADING], height: Math.max(0, end - top) });
  });
  return [...headings.values()];
}

/** The sections in the order the page shows them. */
export function sectionsOf(marks: readonly Mark[]): ResumeSection[] {
  const summary = marks.filter((mark) => sectionOfMark(mark) === "summary").slice(0, 1);
  return [...headingsOf(marks), ...summary]
    .sort((a, b) => a.top - b.top)
    .flatMap((mark) => sectionOfMark(mark) ?? []);
}

/** Whether the page shows its sections in this order, or is still the one from before a move. */
export function isInOrder(marks: readonly Mark[], order: readonly ResumeSection[]): boolean {
  const places = sectionsOf(marks).map((section) => order.indexOf(section));
  return places.every((place, index) => index === 0 || places[index - 1] < place);
}
