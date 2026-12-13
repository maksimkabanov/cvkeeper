import { BasicsForm } from "./basics-section";
import { LIST_SECTIONS, type SectionId } from "./definitions";
import { ListSectionForm } from "./list-section-form";
import { OwnProjectsForm } from "./projects-section";
import { WorkSectionForm } from "./work-section";

export {
  LIST_SECTIONS,
  SECTION_ICONS,
  SECTION_IDS,
  type ListSectionId,
  type SectionId,
} from "./definitions";

/** The editor form of one resume section. */
export function SectionForm({ id }: { id: SectionId }) {
  if (id === "basics") return <BasicsForm />;
  if (id === "work") return <WorkSectionForm />;
  if (id === "projects") return <OwnProjectsForm />;
  const section = LIST_SECTIONS.find((candidate) => candidate.id === id);
  return section ? <ListSectionForm key={id} section={section} /> : null;
}
