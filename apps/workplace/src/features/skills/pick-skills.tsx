import { useState } from "react";
import { Button, Checkbox, Group, Stack, Text, TextInput } from "@mantine/core";
import { ListChecks } from "lucide-react";
import { LoadFailed } from "../../components/load-failed";
import { PageLoader } from "../../components/page-loader";
import { useResumeDocument, useResumeField } from "../profile-data/components/resume-form";
import { useProfileT } from "../profile-data/i18n";
import { schemaAt } from "../profile-data/model/schema";
import { Modal } from "../windows/windows";
import { LevelDots } from "./level-dots";
import { arrangeSkills, type Skill, type SkillList } from "./model";
import { entryOf, fillEntry, holdsSkill, type Picked, putSkills, type SkillEntry } from "./pick";
import { useHasSkills } from "./use-has-skills";
import { useSkills } from "./use-skills";

/** Above the popover of the page editor (300), which it opens from. */
const Z_INDEX = 350;

const KEYWORDS_MAX = schemaAt(["skills", 0, "keywords"])?.maxItems ?? Infinity;
const ENTRIES_MAX = schemaAt(["skills"])?.maxItems ?? Infinity;

/** Opens the skills of the person to put some into the resume, whole groups or single ones. */
export function PickSkillGroups() {
  const { content, update } = useResumeDocument();
  return (
    <PickButton
      label="skills.pick.openGroups"
      there={(group) => entryOf(content, group)?.keywords ?? []}
      asksName
      onPick={(picked) => update((doc) => putSkills(doc, picked, { entries: ENTRIES_MAX, keywords: KEYWORDS_MAX }))}
    />
  );
}

/** The same for one entry of the resume, whatever the groups of what is chosen. */
export function PickSkillsFor({ index }: { index: number }) {
  const { value: entry = {}, set } = useResumeField<SkillEntry>(["skills", index]);
  return (
    <PickButton
      label="skills.pick.open"
      there={() => entry.keywords ?? []}
      onPick={(picked) => set(fillEntry(entry, picked, KEYWORDS_MAX))}
    />
  );
}

type PickProps = {
  /** The skills of the resume where those of this group would go. */
  there: (group: string) => readonly string[];
  /** Whether skills without a group need a name to stand under. */
  asksName?: boolean;
  onPick: (picked: Picked[]) => void;
};

function PickButton({ label, ...props }: PickProps & { label: string }) {
  const { tr } = useProfileT();
  const hasSkills = useHasSkills();
  const [opened, setOpened] = useState(false);
  if (!hasSkills) return null;
  return (
    <>
      <Button
        variant="default"
        size="xs"
        className="self-start pointer-coarse:h-10"
        leftSection={<ListChecks size={14} />}
        onClick={() => setOpened(true)}
      >
        {tr(label)}
      </Button>
      <Modal
        opened={opened}
        onClose={() => setOpened(false)}
        title={tr("skills.pick.title")}
        zIndex={Z_INDEX}
        // Escape closes this window only, not the popover it was opened from
        onKeyDown={(event) => event.key === "Escape" && event.stopPropagation()}
        closeButtonProps={{ "aria-label": tr("skills.close") }}
      >
        <PickList {...props} onClose={() => setOpened(false)} />
      </Modal>
    </>
  );
}

function PickList({ onClose, ...props }: PickProps & { onClose: () => void }) {
  const { tr } = useProfileT();
  const { list, failed, reload } = useSkills();
  if (!list) return failed ? <LoadFailed title={tr("skills.loadFailed")} onRetry={reload} /> : <PageLoader />;
  if (list.skills.length === 0) return <Text size="sm">{tr("skills.pick.empty")}</Text>;
  return <PickForm {...props} list={list} onClose={onClose} />;
}

/** The part of those without a group. */
const UNGROUPED = "";

function PickForm({ list, there, asksName = false, onPick, onClose }: PickProps & { list: SkillList; onClose: () => void }) {
  const { tr } = useProfileT();
  /** The ids chosen in each part: a skill of two groups is chosen in each apart. */
  const [chosen, setChosen] = useState<Record<string, string[]>>({});
  const [other, setOther] = useState(() => tr("skills.pick.other"));

  const { groups, ungrouped } = arrangeSkills(list);
  const parts = [
    ...groups.map(({ group, skills }) => ({ id: group.id, name: group.name, title: group.name, skills })),
    { id: UNGROUPED, name: asksName ? other.trim() : "", title: tr(groups.length > 0 ? "skills.ungrouped" : "skills.all"), skills: ungrouped },
  ].filter(({ skills }) => skills.length > 0);
  const chosenIn = (id: string) => chosen[id] ?? [];
  const count = Object.values(chosen).reduce((sum, ids) => sum + ids.length, 0);
  const needsName = asksName && chosenIn(UNGROUPED).length > 0;

  const add = () => {
    onPick(
      parts.map(({ id, name, skills }) => ({
        group: name,
        names: skills.filter((skill) => chosenIn(id).includes(skill.id)).map((skill) => skill.name),
      })),
    );
    onClose();
  };

  return (
    <Stack gap="lg">
      {parts.map(({ id, name, title, skills }) => {
        const present = there(name);
        const free = skills.filter((skill) => !holdsSkill(present, skill));
        const ids = chosenIn(id);
        const set = (next: string[]) => setChosen((now) => ({ ...now, [id]: next }));
        return (
          <fieldset key={id} className="min-w-0">
            <legend className="contents">
              <Checkbox
                label={title}
                fw={600}
                checked={free.length === 0 || ids.length === free.length}
                indeterminate={ids.length > 0 && ids.length < free.length}
                disabled={free.length === 0}
                onChange={() => set(ids.length === free.length ? [] : free.map((skill) => skill.id))}
              />
            </legend>
            <div className="mt-2 flex flex-wrap gap-x-5 gap-y-2 pl-7">
              {skills.map((skill) => (
                <Checkbox
                  key={skill.id}
                  label={<SkillLabel skill={skill} />}
                  checked={!free.includes(skill) || ids.includes(skill.id)}
                  disabled={!free.includes(skill)}
                  onChange={(event) =>
                    set(event.currentTarget.checked ? [...ids, skill.id] : ids.filter((one) => one !== skill.id))
                  }
                />
              ))}
            </div>
          </fieldset>
        );
      })}
      {needsName && (
        <TextInput
          label={tr("skills.pick.otherLabel")}
          value={other}
          maxLength={100}
          onChange={(event) => setOther(event.currentTarget.value)}
        />
      )}
      <Group justify="flex-end">
        <Button variant="default" onClick={onClose}>
          {tr("skills.cancel")}
        </Button>
        <Button disabled={count === 0 || (needsName && !other.trim())} onClick={add}>
          {tr("skills.pick.add", { count })}
        </Button>
      </Group>
    </Stack>
  );
}

function SkillLabel({ skill: { name, level } }: { skill: Skill }) {
  const { tr } = useProfileT();
  return (
    <span className="inline-flex items-center gap-2">
      <span className="wrap-anywhere">{name}</span>
      {level && (
        <>
          <LevelDots level={level} />
          <span className="sr-only">{tr(`skills.levels.${level}`)}</span>
        </>
      )}
    </span>
  );
}
