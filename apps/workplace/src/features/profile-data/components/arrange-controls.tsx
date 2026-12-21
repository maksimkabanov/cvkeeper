import { Select, SimpleGrid } from "@mantine/core";
import { useProfileT } from "../i18n";
import { PROFILE_GROUPS, PROFILE_SORTS, type Arrangement } from "../model/arrange";

const NO_GROUP = "none";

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
    <SimpleGrid cols={{ base: 1, xs: 2 }} spacing="sm" maw={520}>
      <Select
        label={tr("profiles.arrange.sortLabel")}
        data={PROFILE_SORTS.map((sort) => ({
          value: sort,
          label: tr(`profiles.arrange.sort.${sort}`),
        }))}
        value={value.sort}
        onChange={(sort) => sort && onChange({ ...value, sort })}
        allowDeselect={false}
      />
      <Select
        label={tr("profiles.arrange.groupLabel")}
        data={[NO_GROUP, ...PROFILE_GROUPS].map((group) => ({
          value: group,
          label: tr(`profiles.arrange.group.${group}`),
        }))}
        value={value.group ?? NO_GROUP}
        onChange={(chosen) =>
          onChange({ sort: value.sort, group: PROFILE_GROUPS.find((group) => group === chosen) })
        }
        allowDeselect={false}
      />
    </SimpleGrid>
  );
}
