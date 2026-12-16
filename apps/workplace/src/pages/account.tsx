import { useEffect, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import {
  Alert,
  Button,
  Group,
  Modal,
  Paper,
  PasswordInput,
  Stack,
  Text,
  Title,
} from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { AuthService } from "@repo/api-client";
import { useAuth } from "../components/auth-guard";
import { statusOf } from "../features/profile-data/api";
import { useProfileT } from "../features/profile-data/i18n";

type Me = { name: string; email: string };

/** Message key for a deletion that failed. */
function problemOf(error: unknown): string {
  switch (statusOf(error)) {
    case 403:
      return "account.delete.wrongPassword";
    case 429:
      return "account.delete.tooManyAttempts";
    default:
      return "account.delete.failed";
  }
}

/** Who is signed in, and deleting the account. */
export function AccountPage() {
  const { tr } = useProfileT();
  const [me, setMe] = useState<Me>();
  const [confirming, setConfirming] = useState(false);

  useEffect(() => {
    // Without it the page still works; it only does not name the account
    AuthService.authControllerMe()
      .then((user: Me) => setMe(user))
      .catch(() => undefined);
  }, []);

  return (
    <Stack gap="lg" maw={640}>
      <div>
        <Title order={2}>{tr("account.title")}</Title>
        {me && (
          <Text c="dimmed" mt={4} className="break-words">
            {me.name} · {me.email}
          </Text>
        )}
      </div>

      <Paper withBorder radius="lg" p="md">
        <Stack gap="sm" align="flex-start">
          <Title order={4}>{tr("account.delete.title")}</Title>
          <Text size="sm">{tr("account.delete.description")}</Text>
          <Button
            color="red"
            variant="light"
            onClick={() => setConfirming(true)}
          >
            {tr("account.delete.open")}
          </Button>
        </Stack>
      </Paper>

      <Modal
        opened={confirming}
        onClose={() => setConfirming(false)}
        title={tr("account.delete.title")}
      >
        {/* Mounted only while open, so a typed password is not kept */}
        <DeleteAccountForm
          email={me?.email}
          onCancel={() => setConfirming(false)}
        />
      </Modal>
    </Stack>
  );
}

function DeleteAccountForm({
  email,
  onCancel,
}: {
  email?: string;
  onCancel: () => void;
}) {
  const { tr } = useProfileT();
  const { deleteAccount } = useAuth();
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [problem, setProblem] = useState<string>();
  const [deleting, setDeleting] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setDeleting(true);
    setProblem(undefined);
    try {
      await deleteAccount(password);
    } catch (error) {
      setProblem(problemOf(error));
      setDeleting(false);
      return;
    }
    notifications.show({ message: tr("account.delete.done") });
    // Whoever signs in next starts from the dashboard
    navigate("/", { replace: true });
  };

  return (
    <form onSubmit={(event) => void submit(event)}>
      <Stack gap="md">
        <Alert color="red">{tr("account.delete.warning")}</Alert>
        {email && (
          <Text size="sm" fw={500} className="break-words">
            {email}
          </Text>
        )}
        <PasswordInput
          label={tr("account.delete.password")}
          autoComplete="current-password"
          data-autofocus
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
