import { useResumeDocument } from "../../profile-data/components/resume-form";
import { LIST_SECTIONS, str, type Item } from "../../profile-data/components/sections/definitions";
import { useProfileT } from "../../profile-data/i18n";
import { getAt } from "../../profile-data/model/document";
import { parsePath } from "../../profile-data/model/types";
import { parentOf } from "../model/target";

/** Names a block by its section, or an entry by what it says of itself. */
export function useBlockName() {
  const { tr } = useProfileT();
  const { content } = useResumeDocument();

  return (key: string): string => {
    const path = parsePath(key);
    if (key === "basics.summary") return tr("profileEditor.fields.summary");
    const section = LIST_SECTIONS.find(({ id }) => id === path[0]);
    if (!section || path.length === 1) return tr(`profileEditor.sections.${path[0]}.title`);
    const item = (getAt(content, path) ?? {}) as Item;
    // A project of a company: its form stands under the name of the company
    const title = parentOf(key, content) === section.id ? section.heading(item, "").title : str(item.name);
    return title || tr("profileEditor.array.untitled");
  };
}
