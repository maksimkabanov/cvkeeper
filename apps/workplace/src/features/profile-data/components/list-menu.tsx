import { ActionIcon, Menu } from "@mantine/core";
import { CopyPlus, Eye, FileDown, Handshake, Palette, Replace, SlidersHorizontal, Sparkles, UserPlus } from "lucide-react";
import { useCompany } from "../../company/use-company";
import { useProfileT } from "../i18n";
import { choiceOf, type ChoiceAction } from "../model/choice";
import { PROFILE_GROUPS, PROFILE_SORTS, type Arrangement } from "../model/arrange";

const NO_GROUP = "none";

const ICONS = {
  replace: Replace,
  pdfs: FileDown,
  look: Palette,
  tailor: Sparkles,
  sharing: Eye,
  copies: CopyPlus,
  employees: UserPlus,
  offer: Handshake,
} as const satisfies Record<ChoiceAction, unknown>;

/** What is done with the list as a whole: its order, its groups, and what is done with several profiles. */
export function ListMenu({
  arrangement,
  onArrange,
  actions,
  onChoose,
}: {
  /** Left out while there is nothing to arrange. */
  arrangement: Arrangement | undefined;
  onArrange: (value: Arrangement) => void;
  /** What the user may do with several profiles. */
  actions: ChoiceAction[];
  onChoose: (action: ChoiceAction) => void;
}) {
  const { tr } = useProfileT();
  const { manages } = useCompany();
  const groups = PROFILE_GROUPS.filter((group) => manages || group !== "employee");
  return (
    <Menu position="bottom-end" withinPortal shadow="md">
      <Menu.Target>
        <ActionIcon
          variant="default"
          size={36}
          aria-label={tr("profiles.listMenu")}
          title={tr("profiles.listMenu")}
        >
          <SlidersHorizontal size={16} />
        </ActionIcon>
      </Menu.Target>
      <Menu.Dropdown mah="70dvh" className="overflow-y-auto">
        {arrangement && (
          <>
            <Menu.Label>{tr("profiles.arrange.sortLabel")}</Menu.Label>
            <Menu.RadioGroup
              value={arrangement.sort}
              onChange={(next) => {
                const sort = PROFILE_SORTS.find((item) => item === next);
                if (sort) onArrange({ ...arrangement, sort });
              }}
            >
              {PROFILE_SORTS.map((sort) => (
                <Menu.RadioItem key={sort} value={sort} closeMenuOnClick>
                  {tr(`profiles.arrange.sort.${sort}`)}
                </Menu.RadioItem>
              ))}
            </Menu.RadioGroup>
            <Menu.Label>{tr("profiles.arrange.groupLabel")}</Menu.Label>
            <Menu.RadioGroup
              value={arrangement.group ?? NO_GROUP}
              onChange={(next) =>
                onArrange({
                  sort: arrangement.sort,
                  group: PROFILE_GROUPS.find((group) => group === next),
                })
              }
            >
              {[NO_GROUP, ...groups].map((group) => (
                <Menu.RadioItem key={group} value={group} closeMenuOnClick>
                  {tr(manages && group === "project" ? "company.client.group" : `profiles.arrange.group.${group}`)}
                </Menu.RadioItem>
              ))}
            </Menu.RadioGroup>
          </>
        )}
        {actions.length > 0 && (
          <>
            {arrangement && <Menu.Divider />}
            <Menu.Label>{tr("profiles.choice.menu")}</Menu.Label>
          </>
        )}
        {actions.map((action) => {
          const Icon = ICONS[action];
          return (
            <Menu.Item key={action} leftSection={<Icon size={14} />} onClick={() => onChoose(action)}>
              {tr(choiceOf(action).title)}
            </Menu.Item>
          );
        })}
      </Menu.Dropdown>
    </Menu>
  );
}
