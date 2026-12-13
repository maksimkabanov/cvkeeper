import { ActionIcon, Menu, Stack, Tooltip } from "@mantine/core";
import { ArrowRightLeft, Briefcase, FolderGit2 } from "lucide-react";
import { moveProject, ownProjects } from "../../model/employer-projects";
import { useProfileT } from "../../i18n";
import { ArrayEditor } from "../array-editor";
import { useResumeDocument } from "../resume-form";
import { join, sectionOf, type Item } from "./definitions";
import { ItemFields, SectionHeader } from "./item-fields";

/** Moves a project to another work entry or to the user's own projects. */
export function MoveProjectMenu({ index }: { index: number }) {
  const { tr } = useProfileT();
  const { content, update } = useResumeDocument();
  const current = content.projects?.[index]?.workId;
  const work = content.work ?? [];
  const targets = work.filter((item) => item.id && item.id !== current);
  if (targets.length === 0 && !current) return null;

  const label = tr("profileEditor.array.moveTo");
  return (
    <Menu position="bottom-end" withinPortal>
      <Menu.Target>
        <Tooltip label={label} openDelay={400} withArrow>
          <ActionIcon variant="subtle" color="gray" size="sm" aria-label={label}>
            <ArrowRightLeft size={15} />
          </ActionIcon>
        </Tooltip>
      </Menu.Target>
      <Menu.Dropdown>
        <Menu.Label>{label}</Menu.Label>
        {targets.map((item) => (
          <Menu.Item
            key={item.id}
            leftSection={<Briefcase size={14} />}
            onClick={() => update((doc) => moveProject(doc, index, item.id))}
          >
            {join([item.name, item.position]) || tr("profileEditor.array.untitled")}
          </Menu.Item>
        ))}
        {current && (
          <Menu.Item
            leftSection={<FolderGit2 size={14} />}
            onClick={() => update((doc) => moveProject(doc, index, undefined))}
          >
            {tr("profileEditor.sections.projects.title")}
          </Menu.Item>
        )}
      </Menu.Dropdown>
    </Menu>
  );
}

/** The user's own projects: those done at no work entry of the resume. */
export function OwnProjectsForm() {
  const { tr } = useProfileT();
  const { content } = useResumeDocument();
  const section = sectionOf("projects");

  return (
    <Stack gap="md">
      <SectionHeader id="projects" />
      <ArrayEditor<Item>
        path={["projects"]}
        indexes={ownProjects(content)}
        createItem={() => ({})}
        addLabel={tr("profileEditor.sections.projects.add")}
        emptyText={tr("profileEditor.sections.projects.empty")}
        itemTitle={(item) => section.heading(item, tr("profileEditor.present"))}
        itemActions={(index) => <MoveProjectMenu index={index} />}
        renderItem={(index) => (
          <ItemFields section="projects" base={["projects", index]} fields={section.fields} />
        )}
      />
    </Stack>
  );
}
