import { Fragment } from "react";
import { SimpleGrid, Stack, Title } from "@mantine/core";
import { useProfileT } from "../../i18n";
import { ArrayEditor } from "../array-editor";
import {
  BASICS_FIELDS,
  COUNTRY_FIELD,
  IMAGE_FIELD,
  join,
  LOCATION_FIELDS,
  PROFILE_FIELDS,
  type Item,
} from "./definitions";
import { Field, ItemFields } from "./item-fields";

export function BasicsForm() {
  const { tr } = useProfileT();
  return (
    <Stack gap="lg">
      <Field section="basics" base={["basics"]} def={IMAGE_FIELD} />
      <ItemFields section="basics" base={["basics"]} fields={BASICS_FIELDS} />

      <Stack gap="sm">
        <Title order={3} size="h5">{tr("profileEditor.sections.basics.location")}</Title>
        <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="sm">
          <Field section="location" base={["basics", "location"]} def={COUNTRY_FIELD} />
          {LOCATION_FIELDS.slice(0, 3).map((def) => (
            <Fragment key={def.key}>
              <Field section="location" base={["basics", "location"]} def={def} />
            </Fragment>
          ))}
        </SimpleGrid>
        <Field section="location" base={["basics", "location"]} def={LOCATION_FIELDS[3]} />
      </Stack>

      <Stack gap="sm">
        <Title order={3} size="h5">{tr("profileEditor.sections.basics.profiles")}</Title>
        <ArrayEditor<Item>
          path={["basics", "profiles"]}
          createItem={() => ({})}
          addLabel={tr("profileEditor.sections.basics.addProfile")}
          itemTitle={(item) => ({ title: join([item.network, item.username]) })}
          renderItem={(index) => (
            <ItemFields
              section="profiles"
              base={["basics", "profiles", index]}
              fields={PROFILE_FIELDS}
            />
          )}
        />
      </Stack>
    </Stack>
  );
}
