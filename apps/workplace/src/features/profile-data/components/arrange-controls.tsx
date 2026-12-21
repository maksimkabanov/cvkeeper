import { useState } from "react";
import { ActionIcon, Group, Menu, Tooltip } from "@mantine/core";
import {
  ArrowDownAZ,
  ArrowDownZA,
  CalendarArrowDown,
  ClockArrowDown,
  Layers,
  type LucideIcon,
} from "lucide-react";
import { useProfileT } from "../i18n";
import {
  PROFILE_GROUPS,
  PROFILE_SORTS,
  type Arrangement,
  type ProfileSort,
} from "../model/arrange";

const NO_GROUP = "none";

const SORT_ICONS: Record<ProfileSort, LucideIcon> = {
  updated_desc: ClockArrowDown,
  created_desc: CalendarArrowDown,
  title_asc: ArrowDownAZ,
  title_desc: ArrowDownZA,
};

type Option<T extends string> = { value: T; label: string };

/** An icon that opens a menu to choose one of the options; its hint names the chosen one. */
function IconChoice<T extends string>({
  label,
  icon: Icon,
  active = false,
  options,
  value,
  onChange,
}: {
  label: string;
  icon: LucideIcon;
  active?: boolean;
  options: Option<T>[];
  value: T;
  onChange: (value: T) => void;
}) {
  const [opened, setOpened] = useState(false);
  const chosen = options.find((option) => option.value === value);
  const hint = chosen ? `${label}: ${chosen.label}` : label;
  return (
    <Menu opened={opened} onChange={setOpened} position="bottom-start" withinPortal shadow="md">
      <Menu.Target>
        <Tooltip label={hint} disabled={opened} openDelay={400} withArrow>
          <ActionIcon variant={active ? "filled" : "default"} size={36} aria-label={hint}>
            <Icon size={16} />
          </ActionIcon>
        </Tooltip>
      </Menu.Target>
      <Menu.Dropdown>
        <Menu.Label>{label}</Menu.Label>
        <Menu.RadioGroup
          value={value}
          onChange={(next) => {
            const option = options.find((item) => item.value === next);
            if (option) onChange(option.value);
          }}
        >
          {options.map((option) => (
            <Menu.RadioItem key={option.value} value={option.value} closeMenuOnClick>
              {option.label}
            </Menu.RadioItem>
          ))}
        </Menu.RadioGroup>
      </Menu.Dropdown>
    </Menu>
  );
}

/** How the list of profiles is sorted and grouped. */
export function ArrangeControls({
  value,
  onChange,
}: {
  value: Arrangement;
  onChange: (value: Arrangement) => void;
}) {
  const { tr } = useProfileT();
  return (
    <Group gap="xs" wrap="nowrap">
      <IconChoice
        label={tr("profiles.arrange.sortLabel")}
        icon={SORT_ICONS[value.sort]}
        options={PROFILE_SORTS.map((sort) => ({
          value: sort,
          label: tr(`profiles.arrange.sort.${sort}`),
        }))}
        value={value.sort}
        onChange={(sort) => onChange({ ...value, sort })}
      />
      <IconChoice
        label={tr("profiles.arrange.groupLabel")}
        icon={Layers}
        active={value.group !== undefined}
        options={[NO_GROUP, ...PROFILE_GROUPS].map((group) => ({
          value: group,
          label: tr(`profiles.arrange.group.${group}`),
        }))}
        value={value.group ?? NO_GROUP}
        onChange={(chosen) =>
          onChange({ sort: value.sort, group: PROFILE_GROUPS.find((group) => group === chosen) })
        }
      />
    </Group>
  );
}
