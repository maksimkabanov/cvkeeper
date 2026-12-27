import { ActionIcon, Menu } from "@mantine/core";
import { SlidersHorizontal } from "lucide-react";
import { useCompany } from "../../company/use-company";
import { useProfileT } from "../i18n";
import { PROFILE_GROUPS, PROFILE_SORTS, type Arrangement } from "../model/arrange";

const NO_GROUP = "none";

/** The order of the list and its groups. */
export function ListMenu({
  arrangement,
  onArrange,
}: {
  arrangement: Arrangement;
  onArrange: (value: Arrangement) => void;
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
      </Menu.Dropdown>
    </Menu>
  );
}
