import type { Mark } from "../page-editor/model/marks";
import type { EntryDiff, SectionDiff } from "./revision-diff";

export type ChangedMark = Mark & { kind: "added" | "changed" };

const pathOf = (section: SectionDiff["id"], index: number | undefined) => {
  if (section === "basics") return "basics";
  return `${section === "profiles" ? "basics.profiles" : section}[${index}]`;
};

const ITEM = /^(.+)\[(\d+)\]$/;

/** The parts of a page that show what is different in one entry. */
function marksOf(section: SectionDiff["id"], diff: EntryDiff, marks: readonly Mark[]): Mark[] {
  if (diff.kind === "removed") return [];
  const path = pathOf(section, diff.index);
  if (diff.kind === "added") {
    const whole = marks.filter((mark) => mark.path === path && mark.fields.length === 0);
    return whole.length > 0 ? whole : marks.filter((mark) => mark.path === path || mark.path.startsWith(`${path}.`));
  }
  return diff.fields.flatMap((field) => {
    const name = field.path.slice(section.length + 1);
    // `location.city` is shown as a part of `location`
    const names = [name, name.split(".")[0], ...(name === "entity" ? ["workId"] : [])];
    const items = diff.entry[name];
    const before = field.before.split(/\n| · /);
    const own = marks.filter((mark) => {
      const [, list, index] = ITEM.exec(mark.path) ?? [];
      const item: unknown = list === `${path}.${name}` && Array.isArray(items) ? items[Number(index)] : undefined;
      return typeof item === "string" && !before.includes(item);
    });
    // The new lines of a list say more than all of it
    if (own.length > 0) return own;
    return marks.filter((mark) => mark.path === path && mark.fields.some((shown) => names.includes(shown)));
  });
}

/** What to mark on the page of the employee's version, and how many changes the page does not show. */
export function changedMarks(
  sections: readonly SectionDiff[],
  marks: readonly Mark[],
): { shown: ChangedMark[]; unseen: number } {
  const shown: ChangedMark[] = [];
  let unseen = 0;
  for (const { id, entries } of sections) {
    for (const diff of entries) {
      const found = marksOf(id, diff, marks);
      if (found.length === 0 || diff.kind === "removed") unseen += 1;
      else shown.push(...[...new Set(found)].map((mark) => ({ ...mark, kind: diff.kind as ChangedMark["kind"] })));
    }
  }
  return { shown, unseen };
}
