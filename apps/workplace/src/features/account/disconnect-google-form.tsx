import { useState, type FormEvent } from "react";
import { Button, Group, PasswordInput, Stack, Text } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { AuthService } from "@repo/api-client";
import { useProfileT } from "../profile-data/i18n";
import { AccountEmailField } from "./account-email-field";
import { passwordProblemOf } from "./password-problem";

/** Ends the sign-in with Google, once the account has a password: without one nothing would open the account. */
export function DisconnectGoogleForm({
  email,
  onDisconnected,
  onClose,
}: {
  email: string;
  onDisconnected: () => void;
  onClose: () => void;
}) {
  const { tr } = useProfileT();
  const [password, setPassword] = useState("");
  const [problem, setProblem] = useState<string>();
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setProblem(undefined);
    try {
      await AuthService.authControllerDisconnectGoogle({ currentPassword: password });
      notifications.show({ color: "green", message: tr("account.google.done") });
      onDisconnected();
    } catch (error) {
      setProblem(passwordProblemOf(error, "google"));
      setBusy(false);
    }
  };

  return (
    <form onSubmit={(event) => void submit(event)}>
      <Stack gap="sm">
        <Text size="sm">{tr("account.google.warning")}</Text>
        <AccountEmailField email={email} />
        <PasswordInput
          label={tr("account.password.current")}
          name="current-password"
          autoComplete="current-password"
          autoFocus
          value={password}
          onChange={(event) => setPassword(event.currentTarget.value)}
          error={problem && tr(problem)}
        />
        <Group>
          <Button type="submit" loading={busy} disabled={!password}>
            {tr("account.google.disconnect")}
          </Button>
          <Button variant="subtle" disabled={busy} onClick={onClose}>
            {tr("account.email.cancel")}
          </Button>
        </Group>
      </Stack>
    </form>
  );
}
