import { Button, Group, Stack, Text, Title } from "@mantine/core";
import { modals } from "@mantine/modals";
import {
  addWorkProject,
  newWorkId,
  projectsOf,
  removeWork,
  renameWork,
} from "../../model/employer-projects";
import { useProfileT } from "../../i18n";
import { ArrayEditor } from "../array-editor";
import { useResumeDocument } from "../resume-form";
import { join, period, sectionOf, str, type Item } from "./definitions";
import { ItemFields, SectionHeader } from "./item-fields";
import { MoveProjectMenu } from "./projects-section";

/** Fields of a project done at a work entry: its company is the entry. */
const WORK_PROJECT_FIELDS = sectionOf("projects").fields.filter((def) => def.key !== "entity");

/** Heading of a project card inside its work entry: no company again. */
const workProjectHeading = (item: Item, present: string) => ({
  title: str(item.name),
  subtitle: join([period(item, present), item.type]),
});

/** The projects of one work entry, inside its card. */
function WorkProjects({ workIndex }: { workIndex: number }) {
  const { tr } = useProfileT();
  const { content, update } = useResumeDocument();
  const workId = content.work?.[workIndex]?.id;
  if (!workId) return null;

  return (
    <Stack gap="xs" mt="lg">
      <div>
        <Title order={5}>{tr("profileEditor.sections.work.projects")}</Title>
        <Text size="xs" c="dimmed" mt={2}>
          {tr("profileEditor.sections.work.projectsHint")}
        </Text>
      </div>
      <ArrayEditor<Item>
        path={["projects"]}
        indexes={projectsOf(content, workId)}
        createItem={() => ({})}
        onAdd={() => update((doc) => addWorkProject(doc, workIndex).content)}
        addLabel={tr("profileEditor.sections.work.addProject")}
        itemTitle={(item) => workProjectHeading(item, tr("profileEditor.present"))}
        itemActions={(index) => <MoveProjectMenu index={index} />}
        renderItem={(index) => (
          <ItemFields section="projects" base={["projects", index]} fields={WORK_PROJECT_FIELDS} />
        )}
      />
    </Stack>
  );
}

/** Asks whether the projects of a work entry go with it or stay. */
function useRemoveWork() {
  const { tr } = useProfileT();
  const { content, update } = useResumeDocument();

  return (index: number, forget: () => void) => {
    const remove = (withProjects: boolean) => {
      forget();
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

export function WorkSectionForm() {
  const { tr } = useProfileT();
  const { content, update } = useResumeDocument();
  const removeWithPrompt = useRemoveWork();
  const section = sectionOf("work");

  return (
    <Stack gap="md">
      <SectionHeader id="work" />
      <ArrayEditor<Item>
        path={["work"]}
        createItem={() => ({ id: newWorkId() })}
        addLabel={tr("profileEditor.sections.work.add")}
        emptyText={tr("profileEditor.sections.work.empty")}
        itemTitle={(item) => section.heading(item, tr("profileEditor.present"))}
        onRemove={removeWithPrompt}
        issuePaths={(index) =>
          projectsOf(content, content.work?.[index]?.id).map((project) => ["projects", project])
        }
        renderItem={(index) => (
          <>
            <ItemFields
              section="work"
              base={["work", index]}
              fields={section.fields}
              handlers={{ name: (name) => update((doc) => renameWork(doc, index, name)) }}
            />
            <WorkProjects workIndex={index} />
          </>
        )}
      />
    </Stack>
  );
}
