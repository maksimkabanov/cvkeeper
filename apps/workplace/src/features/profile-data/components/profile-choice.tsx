import { useId } from "react";
import { Button, Card, Checkbox, Group, Text, Title } from "@mantine/core";
import { Star } from "lucide-react";
import { useProfileT } from "../i18n";
import type { ProfileDataSummary } from "../model/types";
import { ProfileHeading } from "./profile-heading";

/** A profile of the list while several are chosen: all of it is the box. */
export function ChoiceCard({
  profile,
  checked,
  disabled,
  onChange,
}: {
  profile: ProfileDataSummary;
  checked: boolean;
  /** Not for this action. */
  disabled: boolean;
  onChange: (checked: boolean) => void;
}) {
  const { tr } = useProfileT();
  return (
    <Card withBorder radius="lg" padding={0} className="transition-colors has-[:checked]:border-primary has-[:checked]:bg-primary/5">
      <Checkbox
        checked={checked}
        disabled={disabled}
        onChange={(event) => onChange(event.currentTarget.checked)}
        label={
          <div className="flex items-start justify-between gap-2">
            <ProfileHeading profile={profile} size="lg" />
            {profile.isMain && (
              <Star size={18} role="img" aria-label={tr("company.main.mark")} className="mt-1 shrink-0 fill-amber-400 text-amber-600" />
            )}
          </div>
        }
        styles={{
          labelWrapper: { minWidth: 0, flex: 1 },
          inner: { margin: "18px 0 0 16px" },
          label: { padding: "16px 16px 16px 12px", cursor: disabled ? "not-allowed" : "pointer" },
        }}
      />
    </Card>
  );
}

type Box = { checked: boolean; indeterminate: boolean };

/** The heading of a group with the box that chooses all of it. */
export function GroupBox({
  title,
  box,
  disabled,
  onChange,
}: {
  title: string;
  box: Box;
  disabled: boolean;
  onChange: (checked: boolean) => void;
}) {
  const id = useId();
  return (
    <>
      <Checkbox id={id} {...box} disabled={disabled} onChange={(event) => onChange(event.currentTarget.checked)} className="shrink-0 self-center" />
      <Title order={2} size="h4" className="min-w-0 wrap-anywhere">
        <label htmlFor={id} className="cursor-pointer">
          {title}
        </label>
      </Title>
    </>
  );
}

/** How many are chosen and the way on, always in sight. */
export function ChoiceBar({
  count,
  max = Infinity,
  busy,
  onCancel,
  onNext,
}: {
  count: number;
  max?: number;
  busy: boolean;
  onCancel: () => void;
  onNext: () => void;
}) {
  const { tr } = useProfileT();
  return (
    // The feedback button has the corner
    <div className="sticky bottom-0 z-10 border-t border-border/60 bg-background py-3 pr-14">
      <Group justify="space-between" gap="xs">
        <Text size="sm" fw={500} role="status">
          {tr("profiles.choice.chosen", { count })}
          {count > max && ` · ${tr("profiles.choice.max", { max })}`}
        </Text>
        <Group gap="xs">
          <Button variant="default" onClick={onCancel}>
            {tr("profiles.cancel")}
          </Button>
          <Button onClick={onNext} loading={busy} disabled={count === 0 || count > max}>
            {tr("profiles.choice.next")}
          </Button>
        </Group>
      </Group>
    </div>
  );
}
