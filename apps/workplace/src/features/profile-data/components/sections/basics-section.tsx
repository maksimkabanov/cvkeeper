import { Fragment } from "react";
import { SimpleGrid, Stack, Title } from "@mantine/core";
import type { FieldDef } from "../../model/field-rows";
import { useProfileT } from "../../i18n";
import { ArrayEditor } from "../array-editor";
import { CountryField, ImageField } from "../fields";
import { join, type Item } from "./definitions";
import { Field, ItemFields, SectionHeader, useFieldText } from "./item-fields";

const BASICS_FIELDS: FieldDef[] = [
  { key: "name", kind: "text" },
  { key: "label", kind: "text" },
  { key: "email", kind: "text" },
  { key: "phone", kind: "text" },
  { key: "url", kind: "text", full: true },
  { key: "summary", kind: "long" },
];

const LOCATION_FIELDS: FieldDef[] = [
  { key: "city", kind: "text" },
  { key: "region", kind: "text" },
  { key: "postalCode", kind: "text" },
  { key: "address", kind: "long" },
];

const PROFILE_FIELDS: FieldDef[] = [
  { key: "network", kind: "text" },
  { key: "username", kind: "text" },
  { key: "url", kind: "text", full: true },
];

export function BasicsForm() {
  const { tr } = useProfileT();
  const text = useFieldText();
  return (
    <Stack gap="lg">
      <SectionHeader id="basics" />
      <ImageField path={["basics", "image"]} label={tr("profileEditor.fields.image")} />
      <ItemFields section="basics" base={["basics"]} fields={BASICS_FIELDS} />

      <Stack gap="sm">
        <Title order={5}>{tr("profileEditor.sections.basics.location")}</Title>
        <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="sm">
          <CountryField
            path={["basics", "location", "countryCode"]}
            label={text("location", "countryCode", "label") ?? "countryCode"}
          />
          {LOCATION_FIELDS.slice(0, 3).map((def) => (
            <Fragment key={def.key}>
              <Field section="location" base={["basics", "location"]} def={def} />
            </Fragment>
          ))}
        </SimpleGrid>
        <Field section="location" base={["basics", "location"]} def={LOCATION_FIELDS[3]} />
      </Stack>

      <Stack gap="sm">
        <Title order={5}>{tr("profileEditor.sections.basics.profiles")}</Title>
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
