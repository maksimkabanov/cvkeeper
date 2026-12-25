import { useState, type FormEvent } from "react";
import { Alert, Button, Group, Stack, TextInput } from "@mantine/core";
import { EmployeesService } from "@repo/api-client";
import { EMPLOYEE_NAME_MAX_LENGTH } from "./employees";
import { usePlanOffer } from "../plans/offer-context";
import { limitReachedOf, statusOf } from "../profile-data/api";
import { useProfileT } from "../profile-data/i18n";
import type { Employee } from "./use-company";

/** As the api allows. */
const EMAIL_MAX_LENGTH = 254;

type Props = {
  /** Left out for a new one. */
  employee: Employee | undefined;
  busy: boolean;
  onBusy: (busy: boolean) => void;
  onCancel: () => void;
  onSaved: (employee: Employee) => void;
};

/** Adds an employee or changes the name and the email of one. */
export function EmployeeForm({ employee, busy, onBusy, onCancel, onSaved }: Props) {
  const { tr } = useProfileT();
  const { offerPlans } = usePlanOffer();
  const [fullName, setFullName] = useState(employee?.fullName ?? "");
  const [email, setEmail] = useState(employee?.email ?? "");
  const [problem, setProblem] = useState<string>();

  const problemOf = (error: unknown) => {
    if (statusOf(error) === 404) return tr("company.employees.gone");
    return tr(statusOf(error) === 400 ? "company.employees.invalid" : "profiles.errorGeneric");
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (busy) return;
    onBusy(true);
    setProblem(undefined);
    const sent = { fullName: fullName.trim(), email: email.trim() || null };
    try {
      onSaved(
        employee
          ? await EmployeesService.employeesControllerUpdate(employee.id, sent)
          : await EmployeesService.employeesControllerCreate(sent),
      );
    } catch (error) {
      const limit = limitReachedOf(error, "employees");
      if (limit === undefined) setProblem(problemOf(error));
      else offerPlans("EMPLOYEES", tr("company.employees.limitReached", { limit }));
    } finally {
      onBusy(false);
    }
  };

  return (
    <form onSubmit={(event) => void submit(event)}>
      <Stack gap="sm">
        <TextInput
          data-autofocus
          label={tr("company.employees.name")}
          name="employee-name"
          // Of somebody else, so the browser has nothing to offer
          autoComplete="off"
          maxLength={EMPLOYEE_NAME_MAX_LENGTH}
          value={fullName}
          onChange={(event) => setFullName(event.currentTarget.value)}
          readOnly={busy}
        />
        <TextInput
          label={tr("company.employees.email")}
          name="employee-email"
          type="email"
          autoComplete="off"
          maxLength={EMAIL_MAX_LENGTH}
          value={email}
          onChange={(event) => setEmail(event.currentTarget.value)}
          readOnly={busy}
        />
        {problem && <Alert color="yellow" role="alert">{problem}</Alert>}
      </Stack>
      <Group justify="flex-end" mt="md" gap="xs">
        <Button variant="default" onClick={onCancel} disabled={busy}>
          {tr("company.cancel")}
        </Button>
        <Button type="submit" loading={busy} disabled={!fullName.trim()}>
          {tr(employee ? "profiles.save" : "company.employees.add")}
        </Button>
      </Group>
    </form>
  );
}
