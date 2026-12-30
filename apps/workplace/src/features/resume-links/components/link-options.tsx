import { Radio, Stack, Switch, Text } from "@mantine/core";
import { AnonymousFields } from "../../company/anonymous-fields";
import { useProfileT } from "../../profile-data/i18n";
import type { photoProblem } from "../../resumes/model/photo-problem";
import type { HideablePart, LinkOptions } from "../api";

const ACCESS = ["ANYONE", "SIGNED_IN"] as const satisfies LinkOptions["access"][];
const PARTS = ["email", "phone", "photo", "references"] as const satisfies HideablePart[];

/** Who may open a link and what they see. */
export function LinkOptionsFields({
  value,
  disabled = false,
  mayAnonymize = false,
  photo,
  whenLeft,
  onChange,
}: {
  value: LinkOptions;
  disabled?: boolean;
  /** The user manages a company, and only its resumes can be anonymous. */
  mayAnonymize?: boolean;
  /** Why readers get no photo even when it is not hidden. */
  photo?: ReturnType<typeof photoProblem>;
  /** Tells of a typed text when its field is left. */
  whenLeft?: boolean;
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
              description={tr(
                access === "ANYONE" && value.anonymous
                  ? "share.access.ANYONE.anonymousHint"
                  : `share.access.${access}.hint`,
              )}
            />
          ))}
        </Stack>
      </Radio.Group>
      <div role="group" aria-label={tr("share.parts.label")} hidden={value.anonymous}>
        <Text size="sm" fw={500}>
          {tr("share.parts.label")}
        </Text>
        <Stack gap="xs" mt="xs">
          {PARTS.map((part) => (
            <Switch
              key={part}
              label={tr(`share.parts.${part}`)}
              description={
                part === "photo" &&
                photo &&
                !value.hidden.includes(part) &&
                tr(photo === "look" ? "share.parts.photoNotInLook" : "profileEditor.page.photoLink")
              }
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
      {(mayAnonymize || value.anonymous) && (
        <div className={value.anonymous ? undefined : "sm:col-span-2"}>
          <AnonymousFields
            value={value.anonymous ? { alias: value.alias } : undefined}
            disabled={disabled}
            whenLeft={whenLeft}
            onChange={(anonymous) =>
              onChange(anonymous ? { anonymous: true, ...anonymous } : { anonymous: false })
            }
          />
        </div>
      )}
    </div>
  );
}
