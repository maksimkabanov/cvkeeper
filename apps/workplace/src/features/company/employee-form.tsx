import { Alert, Button, Checkbox, Group, Stack, TextInput } from "@mantine/core";
import { useMutation } from "@tanstack/react-query";
import { useForm, useWatch } from "react-hook-form";
import { EmployeesService } from "@repo/api-client";
import { EMPLOYEE_CHANGE, EMPLOYEE_EMAIL_MAX_LENGTH, EMPLOYEE_NAME_MAX_LENGTH } from "./employees";
import { usePlanOffer } from "../plans/offer-context";
import { limitReachedOf, statusOf } from "../profile-data/api";
import { useProfileT } from "../profile-data/i18n";
import type { Employee } from "./use-company";

type Props = {
  /** Left out for a new one. */
  employee: Employee | undefined;
  onCancel: () => void;
  /** Whether a new one can be invited to an account at once: only the owner invites. */
  mayInvite: boolean;
  onSaved: (employee: Employee, invite: boolean) => void;
};

/** Named as the inputs in the page. */
type Fields = { "employee-name": string; "employee-email": string; invite: boolean };

/** Adds an employee or changes the name and the email of one. */
export function EmployeeForm({ employee, onCancel, mayInvite, onSaved }: Props) {
  const { tr } = useProfileT();
  const { offerPlans } = usePlanOffer();
  const { register, handleSubmit, setValue, control } = useForm<Fields>({
    defaultValues: { "employee-name": employee?.fullName ?? "", "employee-email": employee?.email ?? "", invite: false },
  });
  const [fullName, email, invite] = useWatch({ control, name: ["employee-name", "employee-email", "invite"] });

  const problemOf = (error: unknown) => {
    if (statusOf(error) === 404) return tr("company.employees.gone");
    return tr(statusOf(error) === 400 ? "company.employees.invalid" : "profiles.errorGeneric");
  };

  const { mutate: save, isPending: busy, error } = useMutation({
    mutationKey: EMPLOYEE_CHANGE,
    mutationFn: (sent: { fullName: string; email: string | null }) =>
      employee
        ? EmployeesService.employeesControllerUpdate(employee.id, sent)
        : EmployeesService.employeesControllerCreate(sent),
    onSuccess: (saved, { email }) => onSaved(saved, invite && email !== null),
    onError: (error) => {
      const limit = limitReachedOf(error, "employees");
      if (limit !== undefined) offerPlans("EMPLOYEES", tr("company.employees.limitReached", { limit }));
    },
  });
  const problem = error && limitReachedOf(error, "employees") === undefined ? problemOf(error) : undefined;

  const submit = handleSubmit((fields) => {
    if (!busy) save({ fullName: fields["employee-name"].trim(), email: fields["employee-email"].trim() || null });
  });

  return (
    <form onSubmit={(event) => void submit(event)}>
      <Stack gap="sm">
        <TextInput
          data-autofocus
          label={tr("company.employees.name")}
          // Of somebody else, so the browser has nothing to offer
          autoComplete="off"
          maxLength={EMPLOYEE_NAME_MAX_LENGTH}
          readOnly={busy}
          {...register("employee-name")}
        />
        <TextInput
          label={tr("company.employees.email")}
          type="email"
          autoComplete="off"
          maxLength={EMPLOYEE_EMAIL_MAX_LENGTH}
          readOnly={busy}
          {...register("employee-email")}
        />
        {mayInvite && !employee && (
          <Checkbox
            label={tr("company.employees.inviteNow")}
            description={tr("company.employees.inviteNowHint")}
            checked={invite && email.trim() !== ""}
            onChange={(event) => setValue("invite", event.currentTarget.checked)}
            disabled={busy || !email.trim()}
          />
        )}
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
