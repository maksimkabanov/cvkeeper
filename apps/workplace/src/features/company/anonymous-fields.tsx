import { Stack, Switch, TextInput } from "@mantine/core";
import { useState } from "react";
import { useProfileT } from "../profile-data/i18n";
import type { Anonymous } from "./use-anonymous-resume";

/** As the api allows. */
const ALIAS_MAX_LENGTH = 60;

/** Whether a resume names the person, and what it says instead. */
export function AnonymousFields({
  value,
  disabled,
  onChange,
  whenLeft = false,
}: {
  value: Anonymous | undefined;
  disabled?: boolean;
  onChange: (value: Anonymous | undefined) => void;
  /** Tells of a new alias when its field is left, not with each letter. */
  whenLeft?: boolean;
}) {
  const { tr } = useProfileT();
  const [typed, setTyped] = useState(value?.alias ?? "");
  const tell = () => {
    if (value && typed.trim() !== value.alias) onChange({ alias: typed.trim() });
  };

  return (
    <Stack gap="sm">
      <Switch
        label={tr("company.anonymous.switch")}
        description={tr("company.anonymous.hint")}
        disabled={disabled}
        checked={value !== undefined}
        onChange={({ currentTarget: { checked } }) =>
          onChange(checked ? { alias: typed.trim() } : undefined)
        }
      />
      {value && (
        <TextInput
          label={tr("company.anonymous.alias")}
          description={tr("company.anonymous.aliasHint")}
          name="alias"
          autoComplete="off"
          maxLength={ALIAS_MAX_LENGTH}
          readOnly={disabled}
          value={typed}
          onChange={({ currentTarget: { value: next } }) => {
            setTyped(next);
            if (!whenLeft) onChange({ alias: next });
          }}
          onBlur={whenLeft ? tell : undefined}
          onKeyDown={(event) => {
            if (whenLeft && event.key === "Enter") tell();
          }}
        />
      )}
    </Stack>
  );
}
