import { useEffect, useRef, useState, type FormEvent } from "react";
import { Alert, Button, Center, Group, Loader, PasswordInput, Stack, Text } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { useAuth } from "../../components/auth-guard";
import { useProfileT } from "../profile-data/i18n";
import { AccountEmailField } from "./account-email-field";
import { passwordProblemOf } from "./password-problem";

type Props = {
  email?: string;
  ownsCompany: boolean;
  /** Nothing to confirm the deletion with yet. */
  noPassword?: boolean;
  onCancel: () => void;
};

/** Asks for the password only once it is known what goes with the account: the owner of a company deletes it too. */
export function DeleteAccountForm({
  checking,
  onRetry,
  ...props
}: Props & { checking: "loading" | "failed" | "done"; onRetry: () => void }) {
  const { tr } = useProfileT();
  if (checking === "done" && props.noPassword) {
    return (
      <Stack gap="md">
        <Text size="sm">{tr("account.setPassword.beforeDelete")}</Text>
        <Group justify="flex-end">
          <Button onClick={props.onCancel}>{tr("account.setPassword.understood")}</Button>
        </Group>
      </Stack>
    );
  }
  if (checking === "done") return <ConfirmForm {...props} />;
  return checking === "failed" ? (
    <Alert color="red" title={tr("account.delete.checkFailed")}>
      <Button size="xs" variant="light" color="red" onClick={onRetry}>
        {tr("lists.retry")}
      </Button>
    </Alert>
  ) : (
    <Center py="xl">
      <Loader />
    </Center>
  );
}

function ConfirmForm({ email, ownsCompany, onCancel }: Props) {
  const { tr } = useProfileT();
  const { deleteAccount } = useAuth();
  const [password, setPassword] = useState("");
  const [problem, setProblem] = useState<string>();
  const [deleting, setDeleting] = useState(false);
  const field = useRef<HTMLInputElement>(null);
  // The window chose its focus while this was still loading
  useEffect(() => field.current?.focus(), []);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setDeleting(true);
    setProblem(undefined);
    try {
      await deleteAccount(password);
    } catch (error) {
      setProblem(passwordProblemOf(error, "delete"));
      setDeleting(false);
      return;
    }
    notifications.show({ message: tr("account.delete.done") });
  };

  return (
    <form onSubmit={(event) => void submit(event)}>
      <Stack gap="md">
        <Alert color="red">{tr(ownsCompany ? "company.deleteWarning" : "account.delete.warning")}</Alert>
        <AccountEmailField email={email} />
        <PasswordInput
          label={tr("account.delete.password")}
          name="current-password"
          autoComplete="current-password"
          ref={field}
          value={password}
          onChange={(event) => setPassword(event.currentTarget.value)}
          error={problem && tr(problem)}
        />
        <Group justify="flex-end">
          <Button variant="default" onClick={onCancel} disabled={deleting}>
            {tr("account.delete.cancel")}
          </Button>
          <Button
            type="submit"
            color="red"
            loading={deleting}
            disabled={!password}
          >
            {tr("account.delete.confirm")}
          </Button>
        </Group>
      </Stack>
    </form>
  );
}
