import { useEffect, useRef, useState, type ReactNode } from "react";
import { Button, Group, Stack, Text } from "@mantine/core";
import { TEXT_INPUTS } from "../../profile-data/components/first-input";
import { useResumeDocument } from "../../profile-data/components/resume-form";
import { ItemFields, type FieldHandlers } from "../../profile-data/components/sections/item-fields";
import { useProfileT } from "../../profile-data/i18n";
import { renameWork } from "../../profile-data/model/employer-projects";
import type { EditTarget } from "../model/target";

/** The fields of what was clicked on the page, made of the fields of the form. */
export function TargetForm({
  target,
  buttons,
  addAnother,
  onDone,
}: {
  target: EditTarget;
  /** What can be done with the entry as a whole. */
  buttons: ReactNode;
  /** A button that goes on with the next entry. */
  addAnother?: ReactNode;
  onDone: () => void;
}) {
  const { tr } = useProfileT();
  const { update } = useResumeDocument();
  const [all, setAll] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const { item } = target;

  useEffect(() => {
    const inputs = root.current?.querySelectorAll<HTMLElement>(TEXT_INPUTS);
    const rows = root.current?.querySelectorAll<HTMLElement>("textarea:not([aria-hidden=true])");
    const input = (item !== undefined && rows?.[item]) || inputs?.[0];
    // On phones the drawer takes the focus a moment later, and gives it to the field marked so
    input?.setAttribute("data-autofocus", "");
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
      <Group justify="space-between" gap="xs" wrap="nowrap">
        <Text fw={600} size="sm">
          {tr(`profileEditor.sections.${target.section}.title`)}
        </Text>
        {buttons}
      </Group>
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
      {addAnother}
    </Stack>
  );
}
