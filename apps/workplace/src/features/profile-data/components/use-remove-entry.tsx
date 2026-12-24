import { Button, Group, Stack, Text } from "@mantine/core";
import { modals } from "@mantine/modals";
import { useProfileT } from "../i18n";
import { getAt } from "../model/document";
import { projectsOf, removeWork } from "../model/employer-projects";
import { isBlankEntry, removeEntry, type EntryList } from "../model/entries";
import type { JsonResume } from "../model/types";
import { useResumeDocument } from "./resume-form";

/**
 * Removes an entry of a list, with a way to bring it back. A work entry with projects
 * asks instead whether they go with it or stay. `forget` runs right before the document
 * changes to the one it gets, and not when the user cancels.
 */
export function useRemoveEntry() {
  const { tr } = useProfileT();
  const { latest, update, offerUndo } = useResumeDocument();

  const askAboutProjects = (index: number, count: number, forget: (next: JsonResume) => void) => {
    const remove = (withProjects: boolean) => {
      modals.close(modalId);
      forget(removeWork(latest(), index, withProjects));
      update((doc) => removeWork(doc, index, withProjects));
    };
    const modalId = modals.open({
      title: tr("profileEditor.sections.work.removeTitle"),
      children: (
        <Stack gap="md">
          <Text size="sm">{tr("profileEditor.sections.work.removeText", { count })}</Text>
          <Group justify="flex-end" gap="xs">
            <Button variant="default" onClick={() => modals.close(modalId)}>
              {tr("profiles.cancel")}
            </Button>
            <Button variant="light" onClick={() => remove(false)}>
              {tr("profileEditor.sections.work.keepProjects")}
            </Button>
            <Button color="red" onClick={() => remove(true)}>
              {tr("profileEditor.sections.work.removeWithProjects")}
            </Button>
          </Group>
        </Stack>
      ),
    });
  };

  return (list: EntryList, index: number, forget: (next: JsonResume) => void = () => {}) => {
    const content = latest();
    const projects = list.path[0] === "work" && list.path.length === 1
      ? projectsOf(content, content.work?.[index]?.id).length
      : 0;
    if (projects > 0) return askAboutProjects(index, projects, forget);
    const entry = getAt(content, [...list.path, index]);
    const blank = isBlankEntry(content, list, index);
    forget(removeEntry(content, list, index));
    update((doc) => removeEntry(doc, list, index));
    if (!blank) offerUndo({ path: list.path, index, entry });
  };
}
