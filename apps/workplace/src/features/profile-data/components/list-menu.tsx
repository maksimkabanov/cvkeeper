import { ActionIcon, Menu } from "@mantine/core";
import { Handshake, Replace, SlidersHorizontal, Sparkles } from "lucide-react";
import { useCompany } from "../../company/use-company";
import { useProfileT } from "../i18n";
import { PROFILE_GROUPS, PROFILE_SORTS, type Arrangement } from "../model/arrange";

const NO_GROUP = "none";

/** What is done with the list as a whole: its order, its groups, and what is done with several profiles. */
export function ListMenu({
  arrangement,
  onArrange,
  onReplace,
  onTailor,
  onOffer,
}: {
  /** Left out while there is nothing to arrange. */
  arrangement: Arrangement | undefined;
  onArrange: (value: Arrangement) => void;
  /** Left out for who may not change the profiles. */
  onReplace?: () => void;
  /** Sends one vacancy for many profiles; only for managers of a company, while tailoring is on. */
  onTailor?: () => void;
  /** Puts several people into an offer to a client; only for managers of a company. */
  onOffer?: () => void;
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
                  {tr(`profiles.arrange.group.${group}`)}
                </Menu.RadioItem>
              ))}
            </Menu.RadioGroup>
          </>
        )}
        {arrangement && onReplace && <Menu.Divider />}
        {onReplace && (
          <Menu.Item leftSection={<Replace size={14} />} onClick={onReplace}>
            {tr("profileReplace.title")}
          </Menu.Item>
        )}
        {onTailor && (
          <Menu.Item leftSection={<Sparkles size={14} />} onClick={onTailor}>
            {tr("company.tailoring.title")}
          </Menu.Item>
        )}
        {onOffer && (
          <Menu.Item leftSection={<Handshake size={14} />} onClick={onOffer}>
            {tr("company.search.toOffer")}
          </Menu.Item>
        )}
      </Menu.Dropdown>
    </Menu>
  );
}
