import { useState, type ChangeEvent } from "react";
import {
  Alert,
  Button,
  Group,
  PasswordInput,
  Stack,
  Text,
  TextInput,
} from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { useMutation } from "@tanstack/react-query";
import { useForm, useWatch } from "react-hook-form";
import { AuthService } from "@repo/api-client";
import { useCooldown } from "@repo/ui/lib/use-cooldown";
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

/** Named as the inputs in the page, by which password managers know them. */
type Fields = Record<"new-email" | "current-password" | "one-time-code", string>;
const FIELD_OF = { email: "new-email", password: "current-password", code: "one-time-code", form: "root" } as const;

/**
 * Changes the account's email in two steps: the new address with the current
 * password, then the code sent to that address.
 */
export function ChangeEmailForm({
  email,
  onChanged,
  onClose,
}: {
  email?: string;
  onChanged: (email: string) => void;
  /** Drops what was typed, and a code that was sent. */
  onClose: () => void;
}) {
  const { tr, locale } = useProfileT();
  // What is typed in the first step is kept until the form is closed: a new code needs it again
  const { register, handleSubmit, setError, setValue, clearErrors, control, formState } = useForm<Fields>({
    defaultValues: { "new-email": "", "current-password": "", "one-time-code": "" },
  });
  const { errors } = formState;
  const [newEmail, password, code] = useWatch({ control, name: ["new-email", "current-password", "one-time-code"] });
  const [codeSent, setCodeSent] = useState(false);
  // The code went through a mail server that inboxes trust less
  const [checkSpam, setCheckSpam] = useState(false);
  const [cooldown, startCooldown] = useCooldown();

  const fail = ({ field, message, availableAt }: EmailChangeProblem) =>
    setError(FIELD_OF[field], {
      message: tr(message, { date: availableAt ? availableAtText(availableAt, locale) : "" }),
    });

  const sending = useMutation({
    mutationFn: () => AuthService.authControllerChangeEmail({ newEmail, currentPassword: password }),
    onSuccess: (sent) => {
      if (sent.checkSpam) setCheckSpam(true);
      setValue("one-time-code", "");
      setCodeSent(true);
      startCooldown(RESEND_COOLDOWN_S);
    },
    onError: (error) => {
      const failed = requestProblem(statusOf(error), limitRefusalOf(error));
      // The fields of the first step are not shown in the second one
      if (failed.field !== "form") setCodeSent(false);
      fail(failed);
    },
  });

  const confirming = useMutation({
    mutationFn: () => AuthService.authControllerConfirmEmailChange({ code }),
    onSuccess: ({ user }) => {
      onChanged(user.email ?? newEmail.trim());
      onClose();
      notifications.show({ color: "green", message: tr("account.email.done") });
    },
    onError: (error) => {
      const failed = confirmProblem(statusOf(error), limitRefusalOf(error));
      if (failed.field === "email") setCodeSent(false);
      fail(failed);
    },
  });
  const busy = sending.isPending || confirming.isPending;

  const sendCode = () => {
    clearErrors();
    sending.mutate();
  };
  const submit = handleSubmit(() => (codeSent ? confirming.mutate() : sending.mutate()));

  const cancel = (
    <Button variant="subtle" disabled={busy} onClick={onClose}>
      {tr("account.email.cancel")}
    </Button>
  );

  return (
    // The key gives each step its own fields: a reused one would skip autoFocus
    // and confuse password managers
    <form key={codeSent ? "code" : "email"} onSubmit={(event) => void submit(event)}>
      <Stack gap="sm">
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
              label={tr("account.email.code")}
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={CODE_LENGTH}
              autoFocus
              {...register("one-time-code", {
                onChange: (event: ChangeEvent<HTMLInputElement>) =>
                  setValue("one-time-code", event.target.value.replace(/\D/g, "")),
              })}
              error={errors["one-time-code"]?.message}
            />
          </>
        ) : (
          <>
            <Text size="sm">{tr("account.email.description")}</Text>
            <AccountEmailField email={email} />
            <TextInput
              type="email"
              label={tr("account.email.new")}
              autoComplete="email"
              autoFocus
              required
              withAsterisk={false}
              {...register("new-email", {
                validate: (typed) => typed.trim().toLowerCase() !== email || tr("account.email.same"),
              })}
              error={errors["new-email"]?.message}
            />
            <PasswordInput
              label={tr("account.password.current")}
              autoComplete="current-password"
              {...register("current-password")}
              error={errors["current-password"]?.message}
            />
          </>
        )}
        {errors.root && (
          <Text size="sm" c="red" role="alert">
            {errors.root.message}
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
              onClick={sendCode}
            >
              {cooldown > 0
                ? tr("account.email.resendIn", { seconds: cooldown })
                : tr("account.email.resend")}
            </Button>
            {cancel}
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
            {cancel}
          </Group>
        )}
      </Stack>
    </form>
  );
}
