import { useState, type FormEvent } from "react";
import { Alert, Button, Group, Stack, Text, TextInput } from "@mantine/core";
import { useMutation } from "@tanstack/react-query";
import { AuthService } from "@repo/api-client";
import { availableAtText } from "../account/limit-refusal";
import { useProfileT } from "../profile-data/i18n";
import { inviteProblemOf, type EmployeeAccount, type InviteProblem } from "./employee-accounts";
import { EMPLOYEE_CHANGE } from "./employees";
import type { Employee } from "./use-company";

type Props = {
  employee: Employee;
  account: EmployeeAccount;
  /** Why the invitation sent before the form opened was refused. */
  refused?: InviteProblem;
  onCancel: () => void;
  onSent: (email: string) => void;
};

/** Sends the link with which an employee makes an account of the company, or gets back into a stopped one. */
export function InviteForm({ employee, account, refused, onCancel, onSent }: Props) {
  const { tr, locale } = useProfileT();
  const [email, setEmail] = useState(account.fixedEmail ?? account.email ?? employee.email ?? "");
  const [problem, setProblem] = useState(refused);

  const { mutate: send, isPending: busy } = useMutation({
    mutationKey: EMPLOYEE_CHANGE,
    mutationFn: (sent: string) =>
      AuthService.companyInvitationsControllerSend({ employeeId: employee.id, email: sent }),
    onMutate: () => setProblem(undefined),
    onSuccess: (_, sent) => onSent(sent),
    onError: (error) => setProblem(inviteProblemOf(error)),
  });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!busy) send(email.trim());
  };

  return (
    <form onSubmit={submit}>
      <Stack gap="sm">
        <Text size="sm" className="wrap-anywhere">
          {tr(account.fixedEmail ? "company.accounts.backText" : "company.accounts.inviteText", {
            name: employee.fullName,
          })}
        </Text>
        <TextInput
          data-autofocus
          label={tr("company.accounts.email")}
          description={account.fixedEmail ? undefined : tr("company.accounts.emailHint")}
          name="employee-email"
          type="email"
          autoComplete="off"
          maxLength={254}
          value={email}
          onChange={(event) => setEmail(event.currentTarget.value)}
          readOnly={busy || account.fixedEmail !== undefined}
        />
        {problem && (
          <Alert color="yellow" role="alert">
            {tr(problem.message, { date: problem.availableAt ? availableAtText(problem.availableAt, locale) : "" })}
          </Alert>
        )}
      </Stack>
      <Group justify="flex-end" mt="md" gap="xs">
        <Button variant="default" onClick={onCancel} disabled={busy}>
          {tr("company.cancel")}
        </Button>
        <Button type="submit" loading={busy} disabled={!email.trim()}>
          {tr("company.accounts.send")}
        </Button>
      </Group>
    </form>
  );
}
