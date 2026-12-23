import { Radio, Stack, Switch, Text } from "@mantine/core";
import { useProfileT } from "../../profile-data/i18n";
import type { HideablePart, LinkOptions } from "../api";

const ACCESS = ["ANYONE", "SIGNED_IN"] as const satisfies LinkOptions["access"][];
const PARTS = ["email", "phone", "photo", "references"] as const satisfies HideablePart[];

/** Who may open a link and what they see. */
export function LinkOptionsFields({
  value,
  disabled = false,
  onChange,
}: {
  value: LinkOptions;
  disabled?: boolean;
  onChange: (change: Partial<LinkOptions>) => void;
}) {
  const { tr } = useProfileT();
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Radio.Group
        label={tr("share.access.label")}
        value={value.access}
        onChange={(access) => onChange({ access: access as LinkOptions["access"] })}
      >
        <Stack gap="xs" mt="xs">
          {ACCESS.map((access) => (
            <Radio
              key={access}
              value={access}
              disabled={disabled}
              label={tr(`share.access.${access}.label`)}
              description={tr(`share.access.${access}.hint`)}
            />
          ))}
        </Stack>
      </Radio.Group>
      <div role="group" aria-label={tr("share.parts.label")}>
        <Text size="sm" fw={500}>
          {tr("share.parts.label")}
        </Text>
        <Stack gap="xs" mt="xs">
          {PARTS.map((part) => (
            <Switch
              key={part}
              label={tr(`share.parts.${part}`)}
              disabled={disabled}
              checked={!value.hidden.includes(part)}
              onChange={({ currentTarget: { checked } }) =>
                onChange({
                  hidden: checked
                    ? value.hidden.filter((hidden) => hidden !== part)
                    : [...value.hidden, part],
                })
              }
            />
          ))}
        </Stack>
      </div>
    </div>
  );
}
