import { useState, type FormEvent } from "react";
import { Button, Group, PasswordInput, Stack, Text } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { useMutation } from "@tanstack/react-query";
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

  const { mutate: disconnect, isPending: busy, error } = useMutation({
    mutationFn: () => AuthService.authControllerDisconnectGoogle({ currentPassword: password }),
    onSuccess: () => {
      notifications.show({ color: "green", message: tr("account.google.done") });
      onDisconnected();
    },
  });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    disconnect();
  };

  return (
    <form onSubmit={submit}>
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
          error={error && tr(passwordProblemOf(error, "google"))}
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
