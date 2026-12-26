import { useEffect, useState } from "react";
import { Button, Card, Group, NumberInput, Text, Title } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { EmployeesService } from "@repo/api-client";
import { useProfileT } from "../profile-data/i18n";
import { useCompany } from "./use-company";

export type EmployeeTailoring = Awaited<ReturnType<typeof EmployeesService.employeesControllerTailoring>>;

const PER_EMPLOYEE_MAX = 20;

/** How much employees may tailor and have; undefined until it is known, and without an answer it stays out of sight. */
export function useEmployeeTailoring() {
  const [tailoring, setTailoring] = useState<EmployeeTailoring>();
  useEffect(() => {
    let current = true;
    EmployeesService.employeesControllerTailoring().then(
      (loaded) => current && setTailoring(loaded),
      () => undefined,
    );
    return () => {
      current = false;
    };
  }, []);
  return { tailoring, setTailoring };
}

/** Lets the owner offer tailoring to employees at the cost of the company; other managers see how it is set. */
export function EmployeeTailoringCard({
  tailoring,
  onChanged,
}: {
  tailoring: EmployeeTailoring;
  onChanged: (tailoring: EmployeeTailoring) => void;
}) {
  const { tr } = useProfileT();
  const { status } = useCompany();
  const owns = status?.company?.role === "OWNER";
  const { available, perEmployee, together } = tailoring;
  const [value, setValue] = useState<number | string>(perEmployee);
  const [busy, setBusy] = useState(false);

  // Nothing to tell a manager who cannot switch it on
  if (!owns && perEmployee === 0) return null;

  const save = async () => {
    setBusy(true);
    try {
      onChanged(await EmployeesService.employeesControllerSetTailoring({ perEmployee: Number(value) }));
      notifications.show({ color: "green", message: tr("company.employeeTailoring.settingSaved") });
    } catch {
      notifications.show({ color: "red", message: tr("profiles.errorGeneric") });
    }
    setBusy(false);
  };

  return (
    <Card withBorder radius="lg" padding="md">
      <Title order={2} size="h5">
        {tr("company.employeeTailoring.title")}
      </Title>
      <Text size="sm" c="dimmed" mt={4}>
        {tr("company.employeeTailoring.description", { limit: together.limit, days: together.days })}
      </Text>
      {owns ? (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (value !== "" && !busy) void save();
          }}
        >
          <Group align="flex-end" gap="xs" mt="sm">
            <NumberInput
              label={tr("company.employeeTailoring.perEmployee", { days: together.days })}
              description={tr("company.employeeTailoring.off")}
              value={value}
              onChange={setValue}
              min={0}
              max={PER_EMPLOYEE_MAX}
              clampBehavior="strict"
              allowDecimal={false}
              allowNegative={false}
              className="min-w-0 max-w-xs flex-1"
            />
            <Button type="submit" variant="default" loading={busy} disabled={value === "" || value === perEmployee}>
              {tr("profiles.save")}
            </Button>
          </Group>
        </form>
      ) : (
        <Text size="sm" mt="sm">
          {tr("company.employeeTailoring.each", { count: perEmployee, days: together.days })}
        </Text>
      )}
      {perEmployee > 0 && (
        <Text size="sm" mt="sm">
          {available
            ? tr("company.employeeTailoring.used", { used: together.used, limit: together.limit })
            : tr("company.employeeTailoring.sleeps")}
        </Text>
      )}
    </Card>
  );
}
