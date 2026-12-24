import { useEffect, useState, type FormEvent } from "react";
import {
  Alert,
  Button,
  Group,
  PasswordInput,
  Stack,
  Text,
  TextInput,
  Title,
} from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { AuthService } from "@repo/api-client";
import { statusOf } from "../profile-data/api";
import { useProfileT } from "../profile-data/i18n";
import { AccountEmailField } from "./account-email-field";
import {
  confirmProblem,
  requestProblem,
  type EmailChangeProblem,
} from "./email-change-problem";
import { availableAtText, limitRefusalOf } from "./limit-refusal";

/** The server sends at most one code a minute. */
const RESEND_COOLDOWN_S = 60;
const CODE_LENGTH = 6;

/**
 * Changes the account's email in two steps: the new address with the current
 * password, then the code sent to that address.
 */
export function ChangeEmailForm({
  email,
  onChanged,
}: {
  email?: string;
  onChanged: (email: string) => void;
}) {
  const { tr, locale } = useProfileT();
  const [newEmail, setNewEmail] = useState("");
  // Kept until the change is done or cancelled: a new code needs it again
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [codeSent, setCodeSent] = useState(false);
  // The code went through a mail server that inboxes trust less
  const [checkSpam, setCheckSpam] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [problem, setProblem] = useState<EmailChangeProblem>();
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown(cooldown - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  const reset = () => {
    setNewEmail("");
    setPassword("");
    setCode("");
    setCodeSent(false);
    setCheckSpam(false);
    setProblem(undefined);
  };

  const sendCode = async () => {
    setBusy(true);
    setProblem(undefined);
    try {
      const sent = await AuthService.authControllerChangeEmail({
        newEmail,
        currentPassword: password,
      });
      if (sent.checkSpam) setCheckSpam(true);
      setCode("");
      setCodeSent(true);
      setCooldown(RESEND_COOLDOWN_S);
    } catch (error) {
      const failed = requestProblem(statusOf(error), limitRefusalOf(error));
      // The fields of the first step are not shown in the second one
      if (failed.field !== "form") setCodeSent(false);
      setProblem(failed);
    } finally {
      setBusy(false);
    }
  };

  const confirm = async () => {
    setBusy(true);
    setProblem(undefined);
    try {
      const { user } = await AuthService.authControllerConfirmEmailChange({
        code,
      });
      reset();
      setCooldown(0);
      onChanged(user.email ?? newEmail.trim());
      notifications.show({ color: "green", message: tr("account.email.done") });
    } catch (error) {
      const failed = confirmProblem(statusOf(error), limitRefusalOf(error));
      if (failed.field === "email") setCodeSent(false);
      setProblem(failed);
    } finally {
      setBusy(false);
    }
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (codeSent) return void confirm();
    if (newEmail.trim().toLowerCase() === email) {
      return setProblem({ field: "email", message: "account.email.same" });
    }
    void sendCode();
  };
  const problemText = ({ message, availableAt }: EmailChangeProblem) =>
    tr(message, {
      date: availableAt ? availableAtText(availableAt, locale) : "",
    });
  const errorOf = (field: EmailChangeProblem["field"]) =>
    problem?.field === field && problemText(problem);

  return (
    // The key gives each step its own fields: a reused one would skip autoFocus
    // and confuse password managers
    <form key={codeSent ? "code" : "email"} onSubmit={submit}>
      <Stack gap="sm">
        <Title order={2} size="h4">{tr("account.email.title")}</Title>
        {codeSent ? (
          <>
            <Text size="sm" className="break-words">
              {tr("account.email.codeSent", { email: newEmail.trim() })}
            </Text>
            {checkSpam && (
              <Alert color="yellow" role="note">
                {tr("account.email.checkSpam")}
              </Alert>
            )}
            <TextInput
              name="one-time-code"
              label={tr("account.email.code")}
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={CODE_LENGTH}
              autoFocus
              value={code}
              onChange={(event) =>
                setCode(event.currentTarget.value.replace(/\D/g, ""))
              }
              error={errorOf("code")}
            />
          </>
        ) : (
          <>
            <Text size="sm">{tr("account.email.description")}</Text>
            <AccountEmailField email={email} />
            <TextInput
              type="email"
              name="new-email"
              label={tr("account.email.new")}
              autoComplete="email"
              required
              withAsterisk={false}
              value={newEmail}
              onChange={(event) => setNewEmail(event.currentTarget.value)}
              error={errorOf("email")}
            />
            <PasswordInput
              label={tr("account.password.current")}
              name="current-password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.currentTarget.value)}
              error={errorOf("password")}
            />
          </>
        )}
        {problem?.field === "form" && (
          <Text size="sm" c="red" role="alert">
            {problemText(problem)}
          </Text>
        )}
        {codeSent ? (
          <Group>
            <Button
              type="submit"
              loading={busy}
              disabled={code.length !== CODE_LENGTH}
            >
              {tr("account.email.confirm")}
            </Button>
            <Button
              variant="default"
              disabled={busy || cooldown > 0}
              onClick={() => void sendCode()}
            >
              {cooldown > 0
                ? tr("account.email.resendIn", { seconds: cooldown })
                : tr("account.email.resend")}
            </Button>
            <Button variant="subtle" disabled={busy} onClick={reset}>
              {tr("account.email.cancel")}
            </Button>
          </Group>
        ) : (
          <Group>
            <Button
              type="submit"
              loading={busy}
              disabled={!newEmail.trim() || !password}
            >
              {tr("account.email.submit")}
            </Button>
          </Group>
        )}
      </Stack>
    </form>
  );
}
