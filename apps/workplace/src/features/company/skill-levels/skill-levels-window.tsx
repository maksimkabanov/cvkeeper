import { Button, Center, Group, Loader, Menu, Stack, Text } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { ChevronDown } from "lucide-react";
import { EmployeeSkillsService } from "@repo/api-client";
import { LoadFailed } from "../../../components/load-failed";
import { codeOf } from "../../profile-data/api";
import { useProfileT } from "../../profile-data/i18n";
import { LevelDots } from "../../skills/level-dots";
import { LevelItems } from "../../skills/skill-chip";
import { Modal } from "../../windows/windows";
import { type EmployeeSkill, type EmployeeSkills, useSkillLevels } from "./skill-levels-query";

/** A proposal as the manager sees it. */
type Proposed = EmployeeSkill & { proposedLevel: number };
const isProposed = (skill: EmployeeSkill): skill is Proposed => skill.proposedLevel !== null;

/**
 * The levels of an employee, which a manager sets and approves; without `employee` those of the user, who proposes them.
 * Mounted while it is open.
 */
export function SkillLevelsWindow({
  employee,
  onClose,
}: {
  employee?: { id: string; fullName: string };
  onClose: () => void;
}) {
  const { tr } = useProfileT();
  const { skills, failed, reload, change, changing } = useSkillLevels(employee?.id);

  /** Whether it is saved; the problem is told here. */
  const run = async (request: () => PromiseLike<EmployeeSkills>): Promise<boolean> => {
    try {
      await change(request);
      return true;
    } catch (error) {
      const changed = codeOf(error) === "SKILL_CHANGED";
      if (changed) reload();
      notifications.show({
        color: changed ? "yellow" : "red",
        message: tr(changed ? "company.skillLevels.changed" : "company.skillLevels.failed"),
      });
      return false;
    }
  };
  const setLevel = ({ name }: EmployeeSkill, level: number | null) =>
    run(() =>
      employee
        ? EmployeeSkillsService.employeeSkillsControllerSet(employee.id, { name, level })
        : EmployeeSkillsService.employeeSkillsControllerPropose({ name, level }),
    );
  /** Without a level the one there is stays. */
  const decide = (employeeId: string, { name, proposedLevel }: Proposed, approves: boolean) =>
    run(() =>
      EmployeeSkillsService.employeeSkillsControllerSet(employeeId, {
        name,
        proposedLevel,
        ...(approves && { level: proposedLevel }),
      }),
    );

  const waiting = employee ? (skills ?? []).filter(isProposed) : [];
  const approveAll = async (employeeId: string) => {
    for (const skill of waiting) if (!(await decide(employeeId, skill, true))) return;
  };
  // What is to be decided comes first
  const shown = [...waiting, ...(skills ?? []).filter((skill) => !waiting.some(({ key }) => key === skill.key))];

  return (
    <Modal
      opened
      onClose={onClose}
      size="lg"
      title={employee ? tr("company.skillLevels.title", { name: employee.fullName }) : tr("company.skillLevels.ownTitle")}
    >
      <Stack gap="md">
        <Text size="sm" c="dimmed">
          {tr(employee ? "company.skillLevels.description" : "company.skillLevels.ownDescription")}
        </Text>
        {!skills ? (
          failed ? (
            <LoadFailed title={tr("company.skillLevels.loadFailed")} onRetry={reload} />
          ) : (
            <Center py="md">
              <Loader />
            </Center>
          )
        ) : shown.length === 0 ? (
          <Text>{tr(employee ? "company.skillLevels.empty" : "company.skillLevels.ownEmpty")}</Text>
        ) : (
          <>
            {employee && waiting.length > 1 && (
              <Button variant="light" className="self-start" loading={changing} onClick={() => void approveAll(employee.id)}>
                {tr("company.skillLevels.approveAll", { count: waiting.length })}
              </Button>
            )}
            <ul className="divide-y divide-border">
              {shown.map((skill) => (
                <li key={skill.key} className="py-2">
                  <Group justify="space-between" wrap="nowrap" gap="sm">
                    <Text className="min-w-0 wrap-anywhere">{skill.name}</Text>
                    <LevelButton
                      name={skill.name}
                      // The employee sees what they have said last
                      level={employee ? skill.level : (skill.proposedLevel ?? skill.level)}
                      onLevel={(level) => void setLevel(skill, level)}
                    />
                  </Group>
                  {isProposed(skill) &&
                    (employee ? (
                      <Decision
                        skill={skill}
                        busy={changing}
                        onDecide={(approves) => void decide(employee.id, skill, approves)}
                      />
                    ) : (
                      <Text size="sm" c="dimmed">
                        {skill.level
                          ? tr("company.skillLevels.waitsBeside", { level: tr(`skills.levels.${skill.level}`) })
                          : tr("company.skillLevels.waits")}
                      </Text>
                    ))}
                </li>
              ))}
            </ul>
          </>
        )}
      </Stack>
    </Modal>
  );
}

/** A level that opens the menu to choose another one. */
export function LevelButton({
  name,
  level,
  onLevel,
}: {
  name: string;
  level: number | null;
  onLevel: (level: number | null) => void;
}) {
  const { tr } = useProfileT();
  const levelName = tr(level ? `skills.levels.${level}` : "skills.noLevel");
  return (
    <Menu position="bottom-end" width={240} withinPortal>
      <Menu.Target>
        <Button
          variant="default"
          size="xs"
          className="shrink-0 pointer-coarse:h-10"
          leftSection={level ? <LevelDots level={level} /> : undefined}
          rightSection={<ChevronDown size={14} />}
          aria-label={tr("company.skillLevels.levelOf", { skill: name, level: levelName })}
        >
          {levelName}
        </Button>
      </Menu.Target>
      <Menu.Dropdown>
        <LevelItems level={level} onLevel={onLevel} />
      </Menu.Dropdown>
    </Menu>
  );
}

function Decision({
  skill: { name, proposedLevel },
  busy,
  onDecide,
}: {
  skill: Proposed;
  busy: boolean;
  onDecide: (approves: boolean) => void;
}) {
  const { tr } = useProfileT();
  const level = tr(`skills.levels.${proposedLevel}`);
  return (
    <Group gap="xs" mt={4} justify="space-between">
      <Text size="sm">{tr("company.skillLevels.proposes", { level })}</Text>
      <Group gap="xs">
        {([true, false] as const).map((approves) => (
          <Button
            key={String(approves)}
            size="xs"
            variant={approves ? "light" : "subtle"}
            color={approves ? undefined : "gray"}
            className="pointer-coarse:h-10"
            disabled={busy}
            aria-label={tr(`company.skillLevels.${approves ? "approveOf" : "refuseOf"}`, { skill: name, level })}
            onClick={() => onDecide(approves)}
          >
            {tr(`company.skillLevels.${approves ? "approve" : "refuse"}`)}
          </Button>
        ))}
      </Group>
    </Group>
  );
}
