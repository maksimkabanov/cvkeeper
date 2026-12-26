import { useEffect, useRef } from "react";
import { Stack } from "@mantine/core";
import { focusField } from "../focus-field";
import { useJsonMode } from "../json-mode";
import { useTarget } from "../resume-form";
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
  const root = useRef<HTMLDivElement>(null);
  const { target, onReached } = useTarget();
  // Fields inside of a folded card are reached by the card
  useEffect(() => {
    if (target && focusField(root.current, target)) onReached();
  }, [target, onReached, json.busy]);
  return (
    <Stack ref={root} gap="md">
      <SectionHeader id={id} action={json.tools && <json.tools.JsonModeButton mode={json} size="md" />} />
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
