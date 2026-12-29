import type { ReactNode } from "react";
import { Group, SimpleGrid, Stack, Text, Title } from "@mantine/core";
import { PickSkillsFor } from "../../../skills/pick-skills";
import { fieldRows, isFullRow, type FieldDef } from "../../model/field-rows";
import type { Path } from "../../model/types";
import { useProfileT } from "../../i18n";
import {
  CountryField,
  DateField,
  ImageField,
  LongTextField,
  StringListField,
  TextField,
} from "../fields";
import { TagInput } from "../tag-input";
import type { SectionId } from "./definitions";

/** Label of a field: specific to the section if translated, else shared. */
function useFieldText() {
  const { tr } = useProfileT();
  return (section: string, key: string, kind: "label" | "placeholder" | "hint") => {
    const keys = [
      `profileEditor.sections.${section}.${kind}s.${key}`,
      ...(kind === "label" ? [`profileEditor.fields.${key}`] : []),
    ];
    const text = tr(keys, undefined, "");
    return text || undefined;
  };
}

/** Stores the value of a field another way than at its path, by field key. */
export type FieldHandlers = Partial<Record<string, (value: string | undefined) => void>>;

export function Field({
  section,
  base,
  def,
  onChange,
}: {
  section: string;
  base: Path;
  def: FieldDef;
  onChange?: (value: string | undefined) => void;
}) {
  const { tr } = useProfileT();
  const text = useFieldText();
  const path = [...base, def.key];
  const props = {
    path,
    label: text(section, def.key, "label") ?? def.key,
    placeholder: text(section, def.key, "placeholder"),
    description: text(section, def.key, "hint"),
  };

  switch (def.kind) {
    case "text":
      return <TextField {...props} onChange={onChange} />;
    case "date":
      return <DateField {...props} />;
    case "long":
      return <LongTextField {...props} />;
    case "country":
      return <CountryField {...props} />;
    case "image":
      return <ImageField {...props} />;
    case "tags":
      return section === "skills" && typeof base[1] === "number" ? (
        <Stack gap={6}>
          <TagInput {...props} />
          <PickSkillsFor index={base[1]} />
        </Stack>
      ) : (
        <TagInput {...props} />
      );
    case "list":
      return <StringListField {...props} addLabel={tr("profileEditor.array.addLine")} />;
  }
}

/** Fields of one item, laid out in the rows of `fieldRows`. */
export function ItemFields({
  section,
  base,
  fields,
  handlers = {},
}: {
  section: string;
  base: Path;
  fields: FieldDef[];
  handlers?: FieldHandlers;
}) {
  const groups = fieldRows(fields);
  return (
    <Stack gap="sm">
      {groups.map((group) =>
        isFullRow(group) ? (
          <Field
            key={group[0].key}
            section={section}
            base={base}
            def={group[0]}
            onChange={handlers[group[0].key]}
          />
        ) : (
          <SimpleGrid key={group[0].key} cols={{ base: 1, sm: 2 }} spacing="sm" verticalSpacing="sm">
            {group.map((def) => (
              <Field
                key={def.key}
                section={section}
                base={base}
                def={def}
                onChange={handlers[def.key]}
              />
            ))}
          </SimpleGrid>
        ),
      )}
    </Stack>
  );
}

export function SectionHeader({ id, action }: { id: SectionId; action?: ReactNode }) {
  const { tr } = useProfileT();
  return (
    <Group justify="space-between" align="flex-start" gap="xs" wrap="nowrap">
      <div className="min-w-0">
        <Title order={2} size="h3">{tr(`profileEditor.sections.${id}.title`)}</Title>
        <Text size="sm" c="dimmed" mt={4}>
          {tr(`profileEditor.sections.${id}.description`)}
        </Text>
      </div>
      {action}
    </Group>
  );
}
