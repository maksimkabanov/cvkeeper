import { Menu } from "@mantine/core";
import { Pencil, Trash2 } from "lucide-react";
import { useProfileT } from "../profile-data/i18n";
import { LevelDots } from "./level-dots";
import { SKILL_LEVELS, type Skill, type SkillGroup } from "./model";

/** Of the choice that takes the level away. */
const NONE = 0;

/** The levels to choose from in a menu, the highest first. */
export function LevelItems({ level, onLevel }: { level: number | null; onLevel: (level: number | null) => void }) {
  const { tr } = useProfileT();
  return (
    <Menu.RadioGroup value={String(level ?? NONE)} onChange={(value) => onLevel(Number(value) || null)}>
      {[...SKILL_LEVELS].reverse().map((one) => (
        <Menu.RadioItem key={one} value={String(one)} closeMenuOnClick rightSection={<LevelDots level={one} />}>
          {tr(`skills.levels.${one}`)}
        </Menu.RadioItem>
      ))}
      <Menu.RadioItem value={String(NONE)} closeMenuOnClick>
        {tr("skills.noLevel")}
      </Menu.RadioItem>
    </Menu.RadioGroup>
  );
}

type SkillChipProps = {
  skill: Skill;
  groups: SkillGroup[];
  onLevel: (level: number | null) => void;
  /** Puts it into the group, or takes it out. */
  onGroup: (group: SkillGroup) => void;
  onRename: () => void;
  onRemove: () => void;
};

/** A skill with its level; a click opens everything that is done with it. */
export function SkillChip({ skill, groups, onLevel, onGroup, onRename, onRemove }: SkillChipProps) {
  const { tr } = useProfileT();
  const { id, name, level } = skill;
  const levelName = level ? tr(`skills.levels.${level}`) : tr("skills.noLevel");

  return (
    <Menu position="bottom-start" width={240} withinPortal>
      <Menu.Target>
        <button
          type="button"
          aria-label={`${name}, ${levelName}`}
          className="flex max-w-full cursor-pointer items-center gap-2 rounded-full border border-border bg-background px-3 py-1.5 text-sm transition-colors hover:border-primary pointer-coarse:min-h-10"
        >
          <span className="wrap-anywhere text-left">{name}</span>
          {level && <LevelDots level={level} />}
        </button>
      </Menu.Target>
      <Menu.Dropdown mah={420} className="overflow-y-auto">
        <Menu.Label>{tr("skills.level")}</Menu.Label>
        <LevelItems level={level} onLevel={onLevel} />
        {groups.length > 0 && (
          <>
            <Menu.Divider />
            <Menu.Label>{tr("skills.groups")}</Menu.Label>
            {groups.map((group) => (
              <Menu.CheckboxItem
                key={group.id}
                checked={group.skillIds.includes(id)}
                onChange={() => onGroup(group)}
              >
                {group.name}
              </Menu.CheckboxItem>
            ))}
          </>
        )}
        <Menu.Divider />
        <Menu.Item leftSection={<Pencil size={14} />} onClick={onRename}>
          {tr("skills.rename")}
        </Menu.Item>
        <Menu.Item color="red" leftSection={<Trash2 size={14} />} onClick={onRemove}>
          {tr("skills.remove")}
        </Menu.Item>
      </Menu.Dropdown>
    </Menu>
  );
}
