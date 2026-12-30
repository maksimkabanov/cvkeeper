import { ActionIcon, Group, Tooltip } from "@mantine/core";
import { ChevronDown, ChevronUp } from "lucide-react";
import { useResumeDocument } from "../../profile-data/components/resume-form";
import { useProfileT } from "../../profile-data/i18n";
import type { ResumeSection } from "../../resumes/model/settings";
import { moveSectionBy } from "../../resumes/model/shown-sections";

/** The order of the sections, which belongs to the look of the resume. */
export type SectionArrangement = {
  order: readonly ResumeSection[];
  /** Undefined for the default order. */
  onChange: (order: ResumeSection[] | undefined) => void;
};

/** The arrows of a section. */
export function SectionButtons({
  section,
  arrangement: { order, onChange },
  disabled = false,
  size = "md",
}: {
  section: ResumeSection;
  arrangement: SectionArrangement;
  /** The page shows an older order. */
  disabled?: boolean;
  size?: "md" | "lg";
}) {
  const { tr } = useProfileT();
  const { content } = useResumeDocument();

  return (
    <Group gap={0} wrap="nowrap">
      {([-1, 1] as const).map((by) => {
        const label = tr(by < 0 ? "profileEditor.array.moveUp" : "profileEditor.array.moveDown");
        const next = moveSectionBy(order, content, section, by);
        const off = disabled || next === false;
        return (
          <Tooltip key={by} label={label} openDelay={300} withArrow>
            <ActionIcon
              variant="subtle"
              color="gray"
              size={size}
              // Not `disabled`: at the end of the way the arrow would lose the focus of the keyboard
              data-disabled={off || undefined}
              aria-disabled={off || undefined}
              onClick={() => {
                if (!disabled && next !== false) onChange(next);
              }}
              aria-label={label}
              className="data-disabled:bg-transparent data-disabled:opacity-30"
            >
              {by < 0 ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
            </ActionIcon>
          </Tooltip>
        );
      })}
    </Group>
  );
}
