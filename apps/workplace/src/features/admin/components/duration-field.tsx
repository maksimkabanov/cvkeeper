import { Group, NativeSelect, NumberInput } from "@mantine/core";
import type { AdminService } from "@repo/api-client";
import { useAdminT } from "../i18n";

export type Duration = NonNullable<Parameters<typeof AdminService.adminControllerGivePlan>[1]["duration"]>;

/** Most of either unit, as `DURATION_MAX` of auth. */
const COUNT_MAX = 365;

type Props = { value: Duration; onChange: (value: Duration) => void; disabled?: boolean };

/** How long a plan is given for: a number of days or months. */
export function DurationField({ value, onChange, disabled }: Props) {
  const { tr } = useAdminT();
  return (
    <Group align="flex-end" gap="xs" wrap="nowrap">
      <NumberInput
        label={tr("admin.plans.duration")}
        min={1}
        max={COUNT_MAX}
        clampBehavior="strict"
        allowDecimal={false}
        disabled={disabled}
        value={value.count}
        onChange={(count) => onChange({ ...value, count: Number(count) })}
      />
      <NativeSelect
        miw={120}
        aria-label={tr("admin.plans.unit")}
        disabled={disabled}
        value={value.unit}
        data={(["DAY", "MONTH"] as const).map((unit) => ({ value: unit, label: tr(`admin.plans.units.${unit}`) }))}
        onChange={({ currentTarget }) => onChange({ ...value, unit: currentTarget.value as Duration["unit"] })}
      />
    </Group>
  );
}
