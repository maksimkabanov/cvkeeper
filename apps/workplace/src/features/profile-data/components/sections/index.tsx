import { Stack } from "@mantine/core";
import { JsonModeButton, useJsonMode } from "../json-mode";
import { BasicsForm } from "./basics-section";
import { LIST_SECTIONS, type SectionId } from "./definitions";
import { SectionHeader } from "./item-fields";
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

/** One resume section: its header, then its form or its JSON. */
export function SectionForm({ id }: { id: SectionId }) {
  const json = useJsonMode([id]);
  return (
    <Stack gap="md">
      <SectionHeader id={id} action={<JsonModeButton mode={json} size="md" />} />
      {json.render(<Fields id={id} />)}
    </Stack>
  );
}

function Fields({ id }: { id: SectionId }) {
  if (id === "basics") return <BasicsForm />;
  if (id === "work") return <WorkSectionForm />;
  if (id === "projects") return <OwnProjectsForm />;
  const section = LIST_SECTIONS.find((candidate) => candidate.id === id);
  return section ? <ListSectionForm key={id} section={section} /> : null;
}
