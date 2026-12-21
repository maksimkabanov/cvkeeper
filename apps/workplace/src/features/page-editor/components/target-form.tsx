import { useEffect, useRef, useState } from "react";
import { Button, Group, Stack, Text } from "@mantine/core";
import { useResumeDocument } from "../../profile-data/components/resume-form";
import { ItemFields, type FieldHandlers } from "../../profile-data/components/sections/item-fields";
import { useProfileT } from "../../profile-data/i18n";
import { renameWork } from "../../profile-data/model/employer-projects";
import type { EditTarget } from "../model/target";

/** Text fields a user can type in, in the order they show; Mantine measures with hidden ones. */
const INPUTS = "input:not([type=file]):not([type=hidden]), textarea:not([aria-hidden=true])";

/** The fields of what was clicked on the page, made of the fields of the form. */
export function TargetForm({ target, onDone }: { target: EditTarget; onDone: () => void }) {
  const { tr } = useProfileT();
  const { update } = useResumeDocument();
  const [all, setAll] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const { item } = target;

  useEffect(() => {
    const inputs = root.current?.querySelectorAll<HTMLElement>(INPUTS);
    const rows = root.current?.querySelectorAll<HTMLElement>("textarea:not([aria-hidden=true])");
    const input = (item !== undefined && rows?.[item]) || inputs?.[0];
    // The popover is not in its place yet: scrolling to it would move the page away
    input?.focus({ preventScroll: true });
  }, [item]);

  const [section, index] = target.base;
  const handlers: FieldHandlers =
    section === "work" && typeof index === "number"
      ? { name: (name) => update((doc) => renameWork(doc, index, name)) }
      : {};

  return (
    <Stack gap="sm" ref={root}>
      <Text fw={600} size="sm">
        {tr(`profileEditor.sections.${target.section}.title`)}
      </Text>
      <ItemFields
        section={target.labels}
        base={target.base}
        fields={all ? target.allFields : target.fields}
        handlers={handlers}
      />
      <Group justify="space-between" gap="xs">
        {!all && target.fields.length < target.allFields.length ? (
          <Button variant="subtle" color="gray" size="xs" onClick={() => setAll(true)}>
            {tr("profileEditor.page.allFields")}
          </Button>
        ) : (
          <span />
        )}
        <Button size="xs" onClick={onDone}>
          {tr("profileEditor.page.done")}
        </Button>
      </Group>
    </Stack>
  );
}
