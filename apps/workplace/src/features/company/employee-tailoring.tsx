import { useState } from "react";
import { Button, Group, NumberInput, Stack, Text } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { useIsMutating, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { EmployeesService } from "@repo/api-client";
import { useProfileT } from "../profile-data/i18n";
import { putQueryData } from "../queries/query-changes";
import { Modal } from "../windows/windows";
import { EMPLOYEE_CHANGE } from "./employees";

type EmployeeTailoring = Awaited<ReturnType<typeof EmployeesService.employeesControllerTailoring>>;

const PER_EMPLOYEE_MAX = 20;
const KEY = ["company", "employee-tailoring"];

/** How much employees may tailor and have; undefined until it is known, and without an answer it stays out of sight. */
export function useEmployeeTailoring() {
  const client = useQueryClient();
  const { data: tailoring } = useQuery({
    queryKey: KEY,
    queryFn: (): Promise<EmployeeTailoring> => EmployeesService.employeesControllerTailoring(),
  });
  const setTailoring = (changed: EmployeeTailoring) => putQueryData(client, KEY, changed);
  return { tailoring, setTailoring };
}

/** Says how much each employee may tailor at the cost of the company, and opens the setting. Only for the owner. */
export function EmployeeTailoringSetting(props: {
  tailoring: EmployeeTailoring;
  onChanged: (tailoring: EmployeeTailoring) => void;
}) {
  const { tr } = useProfileT();
  const [opened, setOpened] = useState(false);
  const busy = useIsMutating({ mutationKey: EMPLOYEE_CHANGE }) > 0;
  const { available, perEmployee, together } = props.tailoring;
  const summary = perEmployee === 0 ? "off" : available ? "on" : "sleeps";
  return (
    <>
      <Modal
        opened={opened}
        onClose={() => !busy && setOpened(false)}
        withCloseButton={!busy}
        title={tr("company.employeeTailoring.title")}
      >
        <TailoringForm {...props} onClose={() => setOpened(false)} />
      </Modal>
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={() => setOpened(true)}
        className="cursor-pointer rounded-sm text-left underline decoration-border underline-offset-4 hover:text-foreground hover:decoration-current pointer-coarse:py-2"
      >
        {tr(`company.employeeTailoring.summary.${summary}`, { count: perEmployee, days: together.days })}
      </button>
    </>
  );
}

/** It starts anew with every opening of the window, which takes it away when it closes. */
function TailoringForm({
  tailoring: { available, perEmployee, together },
  onChanged,
  onClose,
}: {
  tailoring: EmployeeTailoring;
  onChanged: (tailoring: EmployeeTailoring) => void;
  onClose: () => void;
}) {
  const { tr } = useProfileT();
  const [value, setValue] = useState<number | string>(perEmployee);

  const { mutate: save, isPending: busy } = useMutation({
    mutationKey: EMPLOYEE_CHANGE,
    mutationFn: () => EmployeesService.employeesControllerSetTailoring({ perEmployee: Number(value) }),
    onSuccess: (changed) => {
      onChanged(changed);
      notifications.show({ color: "green", message: tr("company.employeeTailoring.settingSaved") });
      onClose();
    },
    onError: () => notifications.show({ color: "red", message: tr("profiles.errorGeneric") }),
  });

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (value !== "" && !busy) save();
      }}
    >
      <Stack gap="md">
        <Text size="sm" c="dimmed">
          {tr("company.employeeTailoring.description", { limit: together.limit, days: together.days })}
        </Text>
        <NumberInput
          data-autofocus
          label={tr("company.employeeTailoring.perEmployee", { days: together.days })}
          description={tr("company.employeeTailoring.off")}
          value={value}
          onChange={setValue}
          min={0}
          max={PER_EMPLOYEE_MAX}
          clampBehavior="strict"
          allowDecimal={false}
          allowNegative={false}
          readOnly={busy}
        />
        {perEmployee > 0 && (
          <Text size="sm">
            {available
              ? tr("company.employeeTailoring.used", { used: together.used, limit: together.limit })
              : tr("company.employeeTailoring.sleeps")}
          </Text>
        )}
      </Stack>
      <Group justify="flex-end" mt="md" gap="xs">
        <Button variant="default" onClick={onClose} disabled={busy}>
          {tr("company.cancel")}
        </Button>
        <Button type="submit" loading={busy} disabled={value === "" || value === perEmployee}>
          {tr("profiles.save")}
        </Button>
      </Group>
    </form>
  );
}
