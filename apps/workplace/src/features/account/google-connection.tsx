import { useState, type FormEvent } from "react";
import { Button, Group, PasswordInput, Stack, Text, Title } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { AuthService } from "@repo/api-client";
import { useProfileT } from "../profile-data/i18n";
import { AccountEmailField } from "./account-email-field";
import { passwordProblemOf } from "./password-problem";

/** Of an account its owner can sign in to with Google. Without a password it cannot end, or nothing would open the account. */
export function GoogleConnection({
  email,
  noPassword,
  onDisconnected,
}: {
  email: string;
  noPassword: boolean;
  onDisconnected: () => void;
}) {
  const { tr } = useProfileT();
  const [asking, setAsking] = useState(false);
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
        <Title order={2} size="h4">{tr("account.google.title")}</Title>
        <Text size="sm">{tr(noPassword ? "account.google.only" : "account.google.description")}</Text>
        {asking && (
          <>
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
          </>
        )}
        {!noPassword && (
          <Group>
            {asking ? (
              <Button key="confirm" type="submit" loading={busy} disabled={!password}>
                {tr("account.google.disconnect")}
              </Button>
            ) : (
              <Button key="open" variant="default" onClick={() => setAsking(true)}>
                {tr("account.google.disconnect")}
              </Button>
            )}
          </Group>
        )}
      </Stack>
    </form>
  );
}
