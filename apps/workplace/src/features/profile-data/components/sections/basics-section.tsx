import { useState } from "react";
import { SimpleGrid, Stack, Title } from "@mantine/core";
import { FoldButton } from "../../../resumes/components/fold-button";
import { useProfileT } from "../../i18n";
import { isWithin, pathKey } from "../../model/types";
import { ArrayEditor } from "../array-editor";
import { useResumeDocument, useTarget } from "../resume-form";
import {
  BASICS_FIELDS,
  COUNTRY_FIELD,
  IMAGE_FIELD,
  join,
  LOCATION_FIELDS,
  PROFILE_FIELDS,
  str,
  type Item,
} from "./definitions";
import { Field, ItemFields } from "./item-fields";

const LOCATION = ["basics", "location"];
const [CITY_FIELD, ...ADDRESS_FIELDS] = LOCATION_FIELDS;
const CONTACT_FIELDS = BASICS_FIELDS.filter(({ kind, full }) => kind === "text" && !full);
const OTHER_FIELDS = BASICS_FIELDS.filter((def) => !CONTACT_FIELDS.includes(def));

/** Few resumes need more of the address than the city: the rest starts folded unless it is filled in. */
function AddressFields() {
  const { tr } = useProfileT();
  const { content } = useResumeDocument();
  const { target } = useTarget();
  const [opened, setOpened] = useState(() => {
    const location: Item = { ...content.basics?.location };
    return ADDRESS_FIELDS.some(({ key }) => str(location[key]).trim() !== "");
  });
  // A field to fix is in it
  const targeted =
    target !== undefined &&
    ADDRESS_FIELDS.some(({ key }) => isWithin(pathKey(target), [...LOCATION, key]));
  if (targeted && !opened) setOpened(true);

  return (
    <Stack gap="sm">
      <div>
        <FoldButton expanded={opened} onToggle={() => setOpened(!opened)}>
          {tr("profileEditor.sections.basics.address")}
        </FoldButton>
      </div>
      {opened && <ItemFields section="location" base={LOCATION} fields={ADDRESS_FIELDS} />}
    </Stack>
  );
}

/** What every resume has comes first, what many do without comes last. */
export function BasicsForm() {
  const { tr } = useProfileT();
  return (
    <Stack gap="lg">
      <Stack gap="sm">
        <ItemFields section="basics" base={["basics"]} fields={CONTACT_FIELDS} />
        <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="sm">
          <Field section="location" base={LOCATION} def={CITY_FIELD} />
          <Field section="location" base={LOCATION} def={COUNTRY_FIELD} />
        </SimpleGrid>
        <ItemFields section="basics" base={["basics"]} fields={OTHER_FIELDS} />
      </Stack>

      <Field section="basics" base={["basics"]} def={IMAGE_FIELD} />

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

      <AddressFields />
    </Stack>
  );
}
