import { useState, type ChangeEvent } from "react";
import { Alert, Button, Checkbox, Group, PasswordInput, Stack, Text, TextInput } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { useMutation } from "@tanstack/react-query";
import { useForm, useWatch } from "react-hook-form";
import { AuthService } from "@repo/api-client";
import { PasswordHint } from "@repo/ui/components/password-hint";
import { isPasswordTooLong, meetsPasswordRequirements } from "@repo/ui/lib/password";
import { statusOf } from "../profile-data/api";
import { useProfileT } from "../profile-data/i18n";
import { AccountEmailField } from "./account-email-field";
import { availableAtText, limitRefusalOf } from "./limit-refusal";

const CODE_LENGTH = 6;

/** Named as the inputs in the page, by which password managers know them. */
type Fields = { "one-time-code": string; "new-password": string; remember: boolean };

/**
 * The first password of an account made with Google. It is set as a forgotten one is, with a code from an email: an open
 * session alone must not be enough. That ends every session, so this device signs in anew.
 */
export function SetPasswordForm({
  email,
  onSet,
  onClose,
}: {
  email: string;
  onSet: () => void;
  onClose: () => void;
}) {
  const { tr, locale } = useProfileT();
  const [codeSent, setCodeSent] = useState(false);
  const { register, handleSubmit, setError, setValue, control, formState } = useForm<Fields>({
    defaultValues: { "one-time-code": "", "new-password": "", remember: false },
  });
  const { errors } = formState;
  const [code, password] = useWatch({ control, name: ["one-time-code", "new-password"] });
  // Sending the first step is no attempt at a password
  const attempted = errors["new-password"] !== undefined;

  const problemOf = (error: unknown) => {
    const refusal = limitRefusalOf(error);
    if (refusal?.kind === "mail") {
      return tr("account.email.mailLimit", { date: availableAtText(refusal.availableAt, locale) });
    }
    if (statusOf(error) === 400) return tr("account.email.invalidCode");
    return tr(statusOf(error) === 429 ? "account.tooManyAttempts" : "account.password.failed");
  };

  const onError = (error: unknown) => setError("root", { message: problemOf(error) });
  const sending = useMutation({
    mutationFn: () => AuthService.authControllerForgotPassword({ email }),
    onSuccess: () => setCodeSent(true),
    onError,
  });
  const saving = useMutation({
    mutationFn: async ({ "one-time-code": code, "new-password": password, remember }: Fields) => {
      await AuthService.authControllerResetPassword({ email, code, password });
      // The password is set: should this fail, the page asks to sign in with it
      await AuthService.authControllerLogin({ email, password, rememberMe: remember }).catch(() => undefined);
    },
    onSuccess: () => {
      notifications.show({ color: "green", message: tr("account.setPassword.done") });
      onSet();
      onClose();
    },
    onError,
  });
  const busy = sending.isPending || saving.isPending;

  const submit = handleSubmit((fields) => (codeSent ? saving.mutate(fields) : sending.mutate()));

  return (
    <form key={codeSent ? "code" : "start"} onSubmit={(event) => void submit(event)}>
      <Stack gap="sm">
        {codeSent ? (
          <>
            <Text size="sm" className="break-words">{tr("account.email.codeSent", { email })}</Text>
            <Alert color="yellow" role="note">{tr("account.email.checkSpam")}</Alert>
            <AccountEmailField email={email} />
            <TextInput
              label={tr("account.email.code")}
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={CODE_LENGTH}
              autoFocus
              {...register("one-time-code", {
                onChange: (event: ChangeEvent<HTMLInputElement>) =>
                  setValue("one-time-code", event.target.value.replace(/\D/g, "")),
              })}
            />
            <PasswordInput
              label={tr("account.password.new")}
              description={<PasswordHint password={password} attempted={attempted} />}
              inputWrapperOrder={["label", "input", "description", "error"]}
              autoComplete="new-password"
              {...register("new-password", {
                validate: {
                  needs: meetsPasswordRequirements,
                  length: (typed) => !isPasswordTooLong(typed) || tr("authCard.errorPasswordTooLong"),
                },
              })}
              error={errors["new-password"]?.message || attempted}
            />
            <Checkbox
              label={tr("authCard.rememberMe")}
              {...register("remember")}
            />
          </>
        ) : (
          <Text size="sm">{tr("account.setPassword.description")}</Text>
        )}
        {errors.root && <Text size="sm" c="red" role="alert">{errors.root.message}</Text>}
        <Group>
          <Button type="submit" autoFocus={!codeSent} loading={busy} disabled={codeSent && (code.length !== CODE_LENGTH || !password)}>
            {tr(codeSent ? "account.setPassword.submit" : "account.email.submit")}
          </Button>
          <Button variant="subtle" disabled={busy} onClick={onClose}>
            {tr("account.email.cancel")}
          </Button>
        </Group>
      </Stack>
    </form>
  );
}
