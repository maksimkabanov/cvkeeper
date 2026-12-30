import { Button, Group, PasswordInput, Stack, Text } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { useMutation } from "@tanstack/react-query";
import { useForm, useWatch } from "react-hook-form";
import { AuthService } from "@repo/api-client";
import { PasswordHint } from "@repo/ui/components/password-hint";
import { isPasswordTooLong, meetsPasswordRequirements } from "@repo/ui/lib/password";
import { useProfileT } from "../profile-data/i18n";
import { AccountEmailField } from "./account-email-field";
import { passwordProblemOf } from "./password-problem";

/** Named as the inputs in the page, by which password managers know them. */
type Fields = Record<"current-password" | "new-password" | "new-password-repeat", string>;

export function ChangePasswordForm({ email, onClose }: { email?: string; onClose: () => void }) {
  const { tr } = useProfileT();
  const { register, handleSubmit, setError, control, formState } = useForm<Fields>({
    defaultValues: { "current-password": "", "new-password": "", "new-password-repeat": "" },
  });
  const { errors, isSubmitted } = formState;
  const [current, next, repeat] = useWatch({
    control,
    name: ["current-password", "new-password", "new-password-repeat"],
  });

  const { mutate: change, isPending: saving } = useMutation({
    mutationFn: (fields: Fields) =>
      AuthService.authControllerChangePassword({
        currentPassword: fields["current-password"],
        newPassword: fields["new-password"],
      }),
    onSuccess: () => {
      onClose();
      notifications.show({ color: "green", message: tr("account.password.done") });
    },
    onError: (error) => setError("current-password", { message: tr(passwordProblemOf(error, "password")) }),
  });

  return (
    <form onSubmit={(event) => void handleSubmit((fields) => change(fields))(event)}>
      <Stack gap="sm">
        <Text size="sm">{tr("account.password.description")}</Text>
        <AccountEmailField email={email} />
        <PasswordInput
          label={tr("account.password.current")}
          autoComplete="current-password"
          autoFocus
          {...register("current-password")}
          error={errors["current-password"]?.message}
        />
        <PasswordInput
          label={tr("account.password.new")}
          description={<PasswordHint password={next} attempted={isSubmitted} />}
          inputWrapperOrder={["label", "input", "description", "error"]}
          autoComplete="new-password"
          {...register("new-password", {
            validate: {
              // The hint tells what is missing
              needs: meetsPasswordRequirements,
              length: (typed) => !isPasswordTooLong(typed) || tr("authCard.errorPasswordTooLong"),
            },
            deps: "new-password-repeat",
          })}
          error={errors["new-password"] && (errors["new-password"].message || true)}
        />
        <PasswordInput
          label={tr("account.password.repeat")}
          autoComplete="new-password"
          {...register("new-password-repeat", {
            validate: (typed, fields) => typed === fields["new-password"] || tr("account.password.differ"),
          })}
          error={errors["new-password-repeat"]?.message}
        />
        <Group>
          <Button type="submit" loading={saving} disabled={!current || !next || !repeat}>
            {tr("account.password.submit")}
          </Button>
          <Button variant="subtle" disabled={saving} onClick={onClose}>
            {tr("account.email.cancel")}
          </Button>
        </Group>
      </Stack>
    </form>
  );
}
