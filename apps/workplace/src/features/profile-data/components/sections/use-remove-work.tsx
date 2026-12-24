import { Button, Group, Stack, Text } from "@mantine/core";
import { modals } from "@mantine/modals";
import { projectsOf, removeWork } from "../../model/employer-projects";
import type { JsonResume } from "../../model/types";
import { useProfileT } from "../../i18n";
import { useResumeDocument } from "../resume-form";

/**
 * Removes a work entry, after asking whether its projects go with it or stay.
 * `forget` runs right before the document changes to the one it gets, and not when the user cancels.
 */
export function useRemoveWork() {
  const { tr } = useProfileT();
  const { content, update } = useResumeDocument();

  return (index: number, forget: (next: JsonResume) => void) => {
    const remove = (withProjects: boolean) => {
      forget(removeWork(content, index, withProjects));
      update((doc) => removeWork(doc, index, withProjects));
    };
    const count = projectsOf(content, content.work?.[index]?.id).length;
    if (count === 0) return remove(false);

    const modalId = modals.open({
      title: tr("profileEditor.sections.work.removeTitle"),
      children: (
        <Stack gap="md">
          <Text size="sm">{tr("profileEditor.sections.work.removeText", { count })}</Text>
          <Group justify="flex-end" gap="xs">
            <Button variant="default" onClick={() => modals.close(modalId)}>
              {tr("profiles.cancel")}
            </Button>
            <Button
              variant="light"
              onClick={() => {
                modals.close(modalId);
                remove(false);
              }}
            >
              {tr("profileEditor.sections.work.keepProjects")}
            </Button>
            <Button
              color="red"
              onClick={() => {
                modals.close(modalId);
                remove(true);
              }}
            >
              {tr("profileEditor.sections.work.removeWithProjects")}
            </Button>
          </Group>
        </Stack>
      ),
    });
  };
}
