import { useRef, useState, type FormEvent } from "react";
import { Alert, Button, Checkbox, Group, PasswordInput, Stack, Text, TextInput, Title } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { AuthService } from "@repo/api-client";
import { PasswordHint } from "@repo/ui/components/password-hint";
import { isPasswordTooLong, meetsPasswordRequirements } from "@repo/ui/lib/password";
import { statusOf } from "../profile-data/api";
import { useProfileT } from "../profile-data/i18n";
import { AccountEmailField } from "./account-email-field";
import { availableAtText, limitRefusalOf } from "./limit-refusal";

const CODE_LENGTH = 6;

/**
 * The first password of an account made with Google. It is set as a forgotten one is, with a code from an email: an open
 * session alone must not be enough. That ends every session, so this device signs in anew.
 */
export function SetPasswordForm({ email, onSet }: { email: string; onSet: () => void }) {
  const { tr, locale } = useProfileT();
  const [codeSent, setCodeSent] = useState(false);
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(false);
  const [attempted, setAttempted] = useState(false);
  const [problem, setProblem] = useState<string>();
  const [busy, setBusy] = useState(false);
  const passwordInput = useRef<HTMLInputElement>(null);

  const problemOf = (error: unknown) => {
    const refusal = limitRefusalOf(error);
    if (refusal?.kind === "mail") {
      return tr("account.email.mailLimit", { date: availableAtText(refusal.availableAt, locale) });
    }
    if (statusOf(error) === 400) return tr("account.email.invalidCode");
    return tr(statusOf(error) === 429 ? "account.tooManyAttempts" : "account.password.failed");
  };

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setProblem(undefined);
    try {
      await action();
    } catch (error) {
      setProblem(problemOf(error));
    } finally {
      setBusy(false);
    }
  };

  const sendCode = () =>
    run(async () => {
      await AuthService.authControllerForgotPassword({ email });
      setCodeSent(true);
    });

  const save = () =>
    run(async () => {
      await AuthService.authControllerResetPassword({ email, code, password });
      // The password is set: should this fail, the page asks to sign in with it
      await AuthService.authControllerLogin({ email, password, rememberMe: remember }).catch(() => undefined);
      notifications.show({ color: "green", message: tr("account.setPassword.done") });
      onSet();
    });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!codeSent) return void sendCode();
    setAttempted(true);
    if (!meetsPasswordRequirements(password)) return passwordInput.current?.focus();
    if (isPasswordTooLong(password)) return setProblem(tr("authCard.errorPasswordTooLong"));
    void save();
  };

  return (
    <form key={codeSent ? "code" : "start"} onSubmit={submit}>
      <Stack gap="sm">
        <Title order={2} size="h4">{tr("account.setPassword.title")}</Title>
        {codeSent ? (
          <>
            <Text size="sm" className="break-words">{tr("account.email.codeSent", { email })}</Text>
            <Alert color="yellow" role="note">{tr("account.email.checkSpam")}</Alert>
            <AccountEmailField email={email} />
            <TextInput
              name="one-time-code"
              label={tr("account.email.code")}
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={CODE_LENGTH}
              autoFocus
              value={code}
              onChange={(event) => setCode(event.currentTarget.value.replace(/\D/g, ""))}
            />
            <PasswordInput
              label={tr("account.password.new")}
              ref={passwordInput}
              description={<PasswordHint password={password} attempted={attempted} />}
              inputWrapperOrder={["label", "input", "description", "error"]}
              name="new-password"
              autoComplete="new-password"
              value={password}
              onChange={(event) => setPassword(event.currentTarget.value)}
              error={attempted && !meetsPasswordRequirements(password)}
            />
            <Checkbox
              label={tr("authCard.rememberMe")}
              checked={remember}
              onChange={(event) => setRemember(event.currentTarget.checked)}
            />
          </>
        ) : (
          <Text size="sm">{tr("account.setPassword.description")}</Text>
        )}
        {problem && <Text size="sm" c="red" role="alert">{problem}</Text>}
        <Group>
          <Button type="submit" loading={busy} disabled={codeSent && (code.length !== CODE_LENGTH || !password)}>
            {tr(codeSent ? "account.setPassword.submit" : "account.email.submit")}
          </Button>
          {codeSent && (
            <Button
              variant="subtle"
              disabled={busy}
              onClick={() => {
                setCodeSent(false);
                setCode("");
                setPassword("");
                setAttempted(false);
                setProblem(undefined);
              }}
            >
              {tr("account.email.cancel")}
            </Button>
          )}
        </Group>
      </Stack>
    </form>
  );
}
