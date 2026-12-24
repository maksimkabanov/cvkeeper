import { useEffect, useState, type FormEvent } from "react";
import {
  Alert,
  Button,
  Group,
  Paper,
  PasswordInput,
  Stack,
  Switch,
  Text,
  Title,
} from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { LogOut } from "lucide-react";
import { AuthService } from "@repo/api-client";
import { LanguagePicker } from "../components/language-picker";
import { Modal } from "../features/windows/windows";
import { useAuth } from "../components/auth-guard";
import { useSignOut } from "../components/use-sign-out";
import { AccountEmailField } from "../features/account/account-email-field";
import { ChangeEmailForm } from "../features/account/change-email-form";
import { CompanySection } from "../features/company/company-section";
import { useCompany } from "../features/company/use-company";
import { AccountPlan } from "../features/plans/components/account-plan";
import { usePageTitle } from "../features/page-title/use-page-title";
import { preferenceOf, setPreference } from "../features/preferences/preferences";
import { statusOf } from "../features/profile-data/api";
import { useProfileT } from "../features/profile-data/i18n";

type Me = { name: string; email: string };

/** As the api requires of a new password. */
const PASSWORD_MIN_LENGTH = 6;

/** Message key for a change or a deletion that failed. */
function problemOf(error: unknown, action: "password" | "delete"): string {
  switch (statusOf(error)) {
    case 403:
      return "account.wrongPassword";
    case 429:
      return "account.tooManyAttempts";
    default:
      return `account.${action}.failed`;
  }
}

/** Who is signed in, the interface language, the plan, the company, the email, the password and deleting the account. */
export function AccountPage() {
  const { tr } = useProfileT();
  usePageTitle(tr("account.title"));
  const signOut = useSignOut();
  const [me, setMe] = useState<Me>();
  const [confirming, setConfirming] = useState(false);
  const { status, setCompany, reload } = useCompany();
  const ownsCompany = status?.company?.role === "OWNER";
  const [warns, setWarns] = useState(() => preferenceOf("warnAboutReaders"));

  useEffect(() => {
    // Without it the page still works; it only does not name the account
    AuthService.authControllerMe()
      .then((user: Me) => setMe(user))
      .catch(() => undefined);
  }, []);

  return (
    <Stack gap="lg" maw={640}>
      <div>
        <Group justify="space-between" wrap="nowrap">
          <Title order={1} size="h2">{tr("account.title")}</Title>
          {/* Wider screens have it in the menu */}
          <Button
            variant="default"
            leftSection={<LogOut size={16} />}
            onClick={() => void signOut()}
            className="shrink-0 md:hidden"
          >
            {tr("workplace.logout")}
          </Button>
        </Group>
        {me && (
          <Text c="dimmed" mt={4} className="break-words">
            {me.name} · {me.email}
          </Text>
        )}
      </div>

      <Paper withBorder radius="lg" p="md">
        <Stack gap="sm" align="flex-start">
          <Title order={2} size="h4">{tr("account.language.title")}</Title>
          <Text size="sm">{tr("account.language.description")}</Text>
          <LanguagePicker />
        </Stack>
      </Paper>

      <Paper withBorder radius="lg" p="md">
        <Stack gap="sm" align="flex-start">
          <Title order={2} size="h4">{tr("account.sharing.title")}</Title>
          <Switch
            checked={warns}
            onChange={({ currentTarget: { checked } }) => {
              setWarns(checked);
              setPreference("warnAboutReaders", checked);
            }}
            label={tr("account.sharing.warn")}
            description={tr("account.sharing.description")}
          />
        </Stack>
      </Paper>

      <Paper withBorder radius="lg" p="md">
        {/* Another company, other limits: they load again */}
        <AccountPlan key={status?.company?.id} />
      </Paper>

      <CompanySection status={status} onChanged={setCompany} onOutdated={() => void reload()} />

      <Paper withBorder radius="lg" p="md">
        <ChangeEmailForm
          email={me?.email}
          onChanged={(email) => setMe((known) => known && { ...known, email })}
        />
      </Paper>

      <Paper withBorder radius="lg" p="md">
        <ChangePasswordForm email={me?.email} />
      </Paper>

      <Paper withBorder radius="lg" p="md">
        <Stack gap="sm" align="flex-start">
          <Title order={2} size="h4">{tr("account.delete.title")}</Title>
          <Text size="sm">{tr(ownsCompany ? "company.deleteDescription" : "account.delete.description")}</Text>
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
          ownsCompany={ownsCompany}
          onCancel={() => setConfirming(false)}
        />
      </Modal>
    </Stack>
  );
}

function ChangePasswordForm({ email }: { email?: string }) {
  const { tr } = useProfileT();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [repeat, setRepeat] = useState("");
  const [problem, setProblem] = useState<{
    field: "current" | "next" | "repeat";
    message: string;
  }>();
  const [saving, setSaving] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (next.length < PASSWORD_MIN_LENGTH) {
      return setProblem({ field: "next", message: "account.password.tooShort" });
    }
    if (next !== repeat) {
      return setProblem({ field: "repeat", message: "account.password.differ" });
    }
    setSaving(true);
    setProblem(undefined);
    try {
      await AuthService.authControllerChangePassword({
        currentPassword: current,
        newPassword: next,
      });
      setCurrent("");
      setNext("");
      setRepeat("");
      notifications.show({ color: "green", message: tr("account.password.done") });
    } catch (error) {
      setProblem({ field: "current", message: problemOf(error, "password") });
    } finally {
      setSaving(false);
    }
  };
  const errorOf = (field: "current" | "next" | "repeat") =>
    problem?.field === field &&
    tr(problem.message, { min: PASSWORD_MIN_LENGTH });

  return (
    <form onSubmit={(event) => void submit(event)}>
      <Stack gap="sm">
        <Title order={2} size="h4">{tr("account.password.title")}</Title>
        <Text size="sm">{tr("account.password.description")}</Text>
        <AccountEmailField email={email} />
        <PasswordInput
          label={tr("account.password.current")}
          name="current-password"
          autoComplete="current-password"
          value={current}
          onChange={(event) => setCurrent(event.currentTarget.value)}
          error={errorOf("current")}
        />
        <PasswordInput
          label={tr("account.password.new")}
          description={tr("authCard.passwordHint")}
          name="new-password"
          autoComplete="new-password"
          value={next}
          onChange={(event) => setNext(event.currentTarget.value)}
          error={errorOf("next")}
        />
        <PasswordInput
          label={tr("account.password.repeat")}
          name="new-password-repeat"
          autoComplete="new-password"
          value={repeat}
          onChange={(event) => setRepeat(event.currentTarget.value)}
          error={errorOf("repeat")}
        />
        <Group>
          <Button type="submit" loading={saving} disabled={!current || !next || !repeat}>
            {tr("account.password.submit")}
          </Button>
        </Group>
      </Stack>
    </form>
  );
}

function DeleteAccountForm({
  email,
  ownsCompany,
  onCancel,
}: {
  email?: string;
  ownsCompany: boolean;
  onCancel: () => void;
}) {
  const { tr } = useProfileT();
  const { deleteAccount } = useAuth();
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
      setProblem(problemOf(error, "delete"));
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
