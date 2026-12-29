import { type ReactNode, useState } from "react";
import { ActionIcon, Button, Group, Menu, Paper, Stack, Text, Title } from "@mantine/core";
import { modals } from "@mantine/modals";
import { notifications } from "@mantine/notifications";
import { EllipsisVertical, FolderPlus, Pencil, Plus, Trash2 } from "lucide-react";
import { SkillsService } from "@repo/api-client";
import { LoadFailed } from "../components/load-failed";
import { PageLoader } from "../components/page-loader";
import { usePageTitle } from "../features/page-title/use-page-title";
import { codeOf } from "../features/profile-data/api";
import { useProfileT } from "../features/profile-data/i18n";
import { arrangeSkills, type Skill, type SkillGroup, type SkillList } from "../features/skills/model";
import { type Asked, NameWindow } from "../features/skills/name-window";
import { SkillChip } from "../features/skills/skill-chip";
import { useSkills } from "../features/skills/use-skills";

/** What a person knows, once for all their resumes, with a level for each skill. */
export function SkillsPage() {
  const { tr } = useProfileT();
  usePageTitle(tr("skills.title"));
  const { list, failed, reload, change } = useSkills();
  /** Stays while its window closes; `id` starts each question anew. */
  const [asked, setAsked] = useState<Asked & { id: number }>();
  const [opened, setOpened] = useState(false);

  const ask = (next: Asked) => {
    setAsked((last) => ({ ...next, id: (last?.id ?? 0) + 1 }));
    setOpened(true);
  };
  const run = (request: () => PromiseLike<SkillList>) =>
    void change(request).catch(() => notifications.show({ color: "red", message: tr("skills.failed") }));
  /** The same from a window, which shows the problem itself. */
  const save = async (request: () => PromiseLike<SkillList>): Promise<string | undefined> => {
    try {
      await change(request);
      return undefined;
    } catch (error) {
      const code = codeOf(error);
      return tr(code === "SKILL_EXISTS" || code === "SKILL_GROUP_EXISTS" ? "skills.taken" : "skills.failed");
    }
  };

  const addSkills = (group?: SkillGroup) =>
    ask({
      title: group ? tr("skills.addTo", { group: group.name }) : tr("skills.add"),
      kind: "skills",
      known: group && list?.skills.filter(({ id }) => !group.skillIds.includes(id)).map(({ name }) => name),
      save: (names) => save(() => SkillsService.skillsControllerAdd({ names, groupId: group?.id })),
    });
  const addGroup = () =>
    ask({
      title: tr("skills.addGroup"),
      kind: "group",
      save: ([name]) => save(() => SkillsService.skillsControllerAddGroup({ name })),
    });
  const removeGroup = ({ id, name }: SkillGroup) =>
    modals.openConfirmModal({
      title: tr("skills.removeGroup"),
      children: <Text size="sm">{tr("skills.removeGroupText", { group: name })}</Text>,
      labels: { confirm: tr("skills.removeGroup"), cancel: tr("skills.cancel") },
      confirmProps: { color: "red" },
      onConfirm: () => run(() => SkillsService.skillsControllerRemoveGroup(id)),
    });

  const chips = (skills: Skill[]) => (
    <ul className="flex flex-wrap gap-2">
      {skills.map((skill) => (
        <li key={skill.id} className="max-w-full">
          <SkillChip
            skill={skill}
            groups={list?.groups ?? []}
            onLevel={(level) => run(() => SkillsService.skillsControllerUpdate(skill.id, { level }))}
            onGroup={({ id, skillIds }) =>
              run(() =>
                SkillsService.skillsControllerUpdateGroup(id, {
                  skillIds: skillIds.includes(skill.id)
                    ? skillIds.filter((one) => one !== skill.id)
                    : [...skillIds, skill.id],
                }),
              )
            }
            onRename={() =>
              ask({
                title: tr("skills.rename"),
                kind: "skill",
                start: skill.name,
                save: ([name]) => save(() => SkillsService.skillsControllerUpdate(skill.id, { name })),
              })
            }
            onRemove={() => run(() => SkillsService.skillsControllerRemove(skill.id))}
          />
        </li>
      ))}
    </ul>
  );
  const { groups, ungrouped } = list ? arrangeSkills(list) : { groups: [], ungrouped: [] };

  return (
    <Stack gap="lg" maw={900}>
      <div>
        <Title order={1} size="h2">{tr("skills.title")}</Title>
        <Text c="dimmed" mt={4}>{tr("skills.description")}</Text>
      </div>
      {!list ? (
        failed ? <LoadFailed title={tr("skills.loadFailed")} onRetry={reload} /> : <PageLoader />
      ) : (
        <>
          <Group gap="xs">
            <Button leftSection={<Plus size={16} />} onClick={() => addSkills()}>
              {tr("skills.add")}
            </Button>
            <Button variant="default" leftSection={<FolderPlus size={16} />} onClick={addGroup}>
              {tr("skills.addGroup")}
            </Button>
          </Group>
          {list.skills.length === 0 && groups.length === 0 && (
            <Paper withBorder radius="lg" p="xl">
              <Text ta="center">{tr("skills.empty")}</Text>
            </Paper>
          )}
          {groups.map(({ group, skills }) => (
            <Section
              key={group.id}
              title={group.name}
              actions={
                <>
                  <ActionIcon
                    size={30}
                    variant="subtle"
                    className="pointer-coarse:size-10"
                    aria-label={tr("skills.addTo", { group: group.name })}
                    onClick={() => addSkills(group)}
                  >
                    <Plus size={16} />
                  </ActionIcon>
                  <Menu position="bottom-end">
                    <Menu.Target>
                      <ActionIcon
                        size={30}
                        variant="subtle"
                        color="gray"
                        className="pointer-coarse:size-10"
                        aria-label={tr("skills.groupMenu", { group: group.name })}
                      >
                        <EllipsisVertical size={16} />
                      </ActionIcon>
                    </Menu.Target>
                    <Menu.Dropdown>
                      <Menu.Item
                        leftSection={<Pencil size={14} />}
                        onClick={() =>
                          ask({
                            title: tr("skills.rename"),
                            kind: "group",
                            start: group.name,
                            save: ([name]) =>
                              save(() => SkillsService.skillsControllerUpdateGroup(group.id, { name })),
                          })
                        }
                      >
                        {tr("skills.rename")}
                      </Menu.Item>
                      <Menu.Item color="red" leftSection={<Trash2 size={14} />} onClick={() => removeGroup(group)}>
                        {tr("skills.removeGroup")}
                      </Menu.Item>
                    </Menu.Dropdown>
                  </Menu>
                </>
              }
            >
              {skills.length > 0 ? chips(skills) : <Text size="sm" c="dimmed">{tr("skills.emptyGroup")}</Text>}
            </Section>
          ))}
          {ungrouped.length > 0 && (
            <Section title={tr(groups.length > 0 ? "skills.ungrouped" : "skills.all")}>{chips(ungrouped)}</Section>
          )}
        </>
      )}
      {asked && <NameWindow key={asked.id} asked={asked} opened={opened} onClose={() => setOpened(false)} />}
    </Stack>
  );
}

function Section({ title, actions, children }: { title: string; actions?: ReactNode; children: ReactNode }) {
  return (
    <Paper component="section" withBorder radius="lg" p="md">
      <Group justify="space-between" wrap="nowrap" mb="sm" mih={30}>
        <Title order={2} size="h5" className="min-w-0 wrap-anywhere">{title}</Title>
        {actions && <Group gap={4} wrap="nowrap">{actions}</Group>}
      </Group>
      {children}
    </Paper>
  );
}
