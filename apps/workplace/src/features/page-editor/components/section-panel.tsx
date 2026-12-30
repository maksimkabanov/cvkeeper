import { Button, Group, Stack, Text } from "@mantine/core";
import { useResumeDocument } from "../../profile-data/components/resume-form";
import { useProfileT } from "../../profile-data/i18n";
import type { ResumeSection } from "../../resumes/model/settings";
import { shownSections } from "../../resumes/model/shown-sections";
import { SectionButtons, type SectionArrangement } from "./section-buttons";

/** Moves a section without a mouse: opened by a tap on its heading, or from the keyboard. */
export function SectionPanel({
  section,
  title,
  arrangement,
  large,
  onDone,
}: {
  section: ResumeSection;
  title: string;
  arrangement: SectionArrangement;
  /** Buttons for fingers. */
  large: boolean;
  onDone: () => void;
}) {
  const { tr } = useProfileT();
  const { content } = useResumeDocument();
  const sections = shownSections(arrangement.order, content);

  return (
    <Stack gap="sm">
      <Group justify="space-between" gap="xs" wrap="nowrap">
        <Text size="sm" role="status" className="min-w-0 wrap-anywhere">
          {tr("sortable.moved", {
            title,
            position: sections.indexOf(section) + 1,
            total: sections.length,
          })}
        </Text>
        <SectionButtons section={section} arrangement={arrangement} size={large ? "lg" : "md"} />
      </Group>
      <Group justify="flex-end">
        <Button size={large ? "md" : "xs"} onClick={onDone}>
          {tr("profileEditor.page.done")}
        </Button>
      </Group>
    </Stack>
  );
}
