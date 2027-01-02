import { Stack, Text, Title } from "@mantine/core";
import {
  addWorkProject,
  newWorkId,
  projectsOf,
  renameWork,
} from "../../model/employer-projects";
import { useProfileT } from "../../i18n";
import { ArrayEditor } from "../array-editor";
import { useResumeDocument } from "../resume-form";
import { join, period, sectionOf, str, WORK_PROJECT_FIELDS, type Item } from "./definitions";
import { ItemFields } from "./item-fields";
import { MoveProjectMenu } from "./projects-section";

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
        <Title order={3} size="h5">{tr("profileEditor.sections.work.projects")}</Title>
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

/** One job with its projects. */
export function WorkEntry({ index }: { index: number }) {
  const { update } = useResumeDocument();
  return (
    <>
      <ItemFields
        section="work"
        base={["work", index]}
        fields={sectionOf("work").fields}
        handlers={{ name: (name) => update((doc) => renameWork(doc, index, name)) }}
      />
      <WorkProjects workIndex={index} />
    </>
  );
}

export function WorkSectionForm() {
  const { tr } = useProfileT();
  const { content } = useResumeDocument();
  const section = sectionOf("work");

  return (
    <ArrayEditor<Item>
      path={["work"]}
      createItem={() => ({ id: newWorkId() })}
      addLabel={tr("profileEditor.sections.work.add")}
      emptyText={tr("profileEditor.sections.work.empty")}
      itemTitle={(item) => section.heading(item, tr("profileEditor.present"))}
      issuePaths={(index) =>
        projectsOf(content, content.work?.[index]?.id).map((project) => ["projects", project])
      }
      renderItem={(index) => <WorkEntry index={index} />}
    />
  );
}
