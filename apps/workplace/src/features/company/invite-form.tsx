import { useState, type FormEvent } from "react";
import { Alert, Button, Group, Stack, Text, TextInput } from "@mantine/core";
import { AuthService } from "@repo/api-client";
import { availableAtText } from "../account/limit-refusal";
import { useProfileT } from "../profile-data/i18n";
import { inviteProblemOf, type EmployeeAccount } from "./employee-accounts";
import type { Employee } from "./use-company";

type Props = {
  employee: Employee;
  account: EmployeeAccount;
  busy: boolean;
  onBusy: (busy: boolean) => void;
  onCancel: () => void;
  onSent: (email: string) => void;
};

/** Sends the link with which an employee makes an account of the company, or gets back into a stopped one. */
export function InviteForm({ employee, account, busy, onBusy, onCancel, onSent }: Props) {
  const { tr, locale } = useProfileT();
  const [email, setEmail] = useState(account.fixedEmail ?? account.email ?? employee.email ?? "");
  const [problem, setProblem] = useState<string>();

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (busy) return;
    onBusy(true);
    setProblem(undefined);
    const sent = email.trim();
    try {
      await AuthService.companyInvitationsControllerSend({ employeeId: employee.id, email: sent });
      onSent(sent);
    } catch (error) {
      const { message, availableAt } = inviteProblemOf(error);
      setProblem(tr(message, { date: availableAt ? availableAtText(availableAt, locale) : "" }));
    } finally {
      onBusy(false);
    }
  };

  return (
    <form onSubmit={(event) => void submit(event)}>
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
            {problem}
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
