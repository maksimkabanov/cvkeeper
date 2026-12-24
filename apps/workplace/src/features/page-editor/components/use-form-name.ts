import { useResumeDocument } from "../../profile-data/components/resume-form";
import { sectionOf, str, type Item } from "../../profile-data/components/sections/definitions";
import { useProfileT } from "../../profile-data/i18n";
import { getAt } from "../../profile-data/model/document";
import { entryPathOf, placeOf } from "../../profile-data/model/entries";
import { parsePath } from "../../profile-data/model/types";
import type { Editing } from "../model/editing";
import { targetOf } from "../model/target";
import { addLabelOf } from "./entry-buttons";

/** Names a form: by its entry, for the way back to it, or by the kind of the entry, for its own title. */
export function useFormName() {
  const { tr } = useProfileT();
  const { content } = useResumeDocument();

  return (editing: Editing, as: "entry" | "title" = "entry"): string => {
    const target = targetOf(editing, content);
    const sectionTitle = tr(`profileEditor.sections.${target?.section ?? "basics"}.title`);
    const path = entryPathOf(parsePath(editing.path));
    const place = placeOf(content, path);
    if (!target || !place) return sectionTitle;

    const { list } = place;
    const company = list.workId && content.work?.find(({ id }) => id === list.workId)?.name;
    const kind = editing.added
      ? tr(addLabelOf(list))
      : list.workId
        ? tr("profileEditor.sections.work.projects")
        : sectionTitle;
    if (as === "title") return company ? `${kind} · ${company}` : kind;

    const item = (getAt(content, path) ?? {}) as Item;
    if (target.section === "basics") return str(item.network) || kind;
    if (list.workId) return str(item.name) || kind;
    return sectionOf(target.section).heading(item, "").title || kind;
  };
}
