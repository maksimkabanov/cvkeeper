import { useEffect, useRef, useState, type FormEvent } from "react";
import { useLocation } from "react-router";
import {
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
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { LogOut } from "lucide-react";
import { AuthService } from "@repo/api-client";
import { PasswordHint } from "@repo/ui/components/password-hint";
import { isPasswordTooLong, meetsPasswordRequirements } from "@repo/ui/lib/password";
import { useAuth } from "../components/auth-guard";
import { LanguagePicker } from "../components/language-picker";
import { Modal } from "../features/windows/windows";
import { useSignOut } from "../components/use-sign-out";
import { AccountEmailField } from "../features/account/account-email-field";
import { ChangeEmailForm } from "../features/account/change-email-form";
import { DownloadMyData } from "../features/account/download-my-data";
import { DeleteAccountForm } from "../features/account/delete-account-form";
import { DisconnectGoogleForm } from "../features/account/disconnect-google-form";
import { SetPasswordForm } from "../features/account/set-password-form";
import { SettingRow, SignInRow } from "../features/account/setting-row";
import { passwordProblemOf } from "../features/account/password-problem";
import { CompanySection } from "../features/company/company-section";
import { asksForCompany } from "../features/company/create-company";
import { useCompany } from "../features/company/use-company";
import { AccountPlan } from "../features/plans/components/account-plan";
import { useNewPlan } from "../features/plans/new-plan-context";
import { usePageTitle } from "../features/page-title/use-page-title";
import { preferenceOf, setPreference } from "../features/preferences/preferences";
import { useProfileT } from "../features/profile-data/i18n";
import { putQueryData } from "../features/queries/query-changes";

type Me = { name: string; email: string };
const ME = ["account", "me"];

/** How often, and how many times, to ask whether an accepted plan has reached the api. */
const PLAN_ASK_MS = 5_000;
const PLAN_ASKS_MAX = 60;

/** Who is signed in, the plan, the interface language, sharing, the company, the ways to sign in, a copy of the data and deleting the account. */
export function AccountPage() {
  const { tr } = useProfileT();
  usePageTitle(tr("account.title"));
  const signOut = useSignOut();
  const { ofCompany, person, google, noPassword, setSignIn } = useAuth();
  const client = useQueryClient();
  // Without it the page still works; it only does not name the account
  const { data: me } = useQuery({
    queryKey: ME,
    queryFn: async (): Promise<Me> => {
      const user = await AuthService.authControllerMe();
      // Another tab or device may have changed it since the app opened
      setSignIn(user);
      return user;
    },
  });
  const [confirming, setConfirming] = useState(false);
  const { status, checking, setCompany, reload, onlyReads } = useCompany();
  // Another tab may have made a company since the app opened
  useEffect(reload, [reload]);
  const { showNewPlan } = useNewPlan();
  const { state } = useLocation();
  const ownsCompany = status?.company?.role === "OWNER";
  const startsCreating = asksForCompany(state);
  const asks = useRef(0);
  // The api learns of a new plan a little later when it was away for a moment
  useEffect(() => {
    if (!startsCreating || checking !== "done" || status?.enabled || asks.current >= PLAN_ASKS_MAX) return;
    const timer = setTimeout(() => {
      asks.current++;
      reload();
    }, PLAN_ASK_MS);
    return () => clearTimeout(timer);
  }, [startsCreating, checking, status, reload]);
  const [warns, setWarns] = useState(() => preferenceOf("warnAboutReaders"));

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
        {/* Another company, other limits: they load again */}
        <AccountPlan key={status?.company?.id} onlyReads={onlyReads} />
      </Paper>

      <Paper withBorder radius="lg" p="md">
        <SettingRow title={tr("account.language.title")} action={<LanguagePicker />}>
          {tr("account.language.description")}
        </SettingRow>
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

      <CompanySection
        status={status}
        onChanged={(company) => {
          setCompany(company);
          // Its plan may have waited for the company
          if (!status?.company) void showNewPlan();
        }}
        onOutdated={reload}
        startsCreating={startsCreating}
      />

      <Paper withBorder radius="lg" p="md">
        <Stack gap="lg">
          <Title order={2} size="h4">{tr("account.signIn")}</Title>
          <SignInRow
            title={tr("account.email.title")}
            value={
              <>
                {/* A space until it loads keeps the page from jumping */}
                <div>{me?.email ?? "\u00a0"}</div>
                {(ofCompany || noPassword) && (
                  <Text size="sm" c="dimmed">
                    {tr(ofCompany ? "account.ofCompany" : "account.setPassword.beforeEmail")}
                  </Text>
                )}
              </>
            }
            open={ofCompany || noPassword ? undefined : tr("account.email.confirm")}
            form={(close) => (
              <ChangeEmailForm
                email={me?.email}
                onChanged={(email) => putQueryData<Me>(client, ME, (known) => ({ name: known?.name ?? person.name, email }))}
                onClose={close}
              />
            )}
          />
          <SignInRow
            title={tr("account.password.title")}
            value={tr(noPassword ? "account.setPassword.none" : "account.password.isSet")}
            open={tr(noPassword ? "account.setPassword.title" : "account.password.submit")}
            form={(close) =>
              noPassword ? (
                <SetPasswordForm
                  email={me?.email ?? person.email}
                  onSet={() => setSignIn({ google, noPassword: false })}
                  onClose={close}
                />
              ) : (
                <ChangePasswordForm email={me?.email} onClose={close} />
              )
            }
          />
          {google && (
            <SignInRow
              // Closes the question for the password after a change
              key={String(noPassword)}
              title={tr("account.google.title")}
              value={tr(noPassword ? "account.google.only" : "account.google.description")}
              open={noPassword ? undefined : tr("account.google.disconnect")}
              form={(close) => (
                <DisconnectGoogleForm
                  email={me?.email ?? person.email}
                  onDisconnected={() => setSignIn({ google: false, noPassword })}
                  onClose={close}
                />
              )}
            />
          )}
        </Stack>
      </Paper>

      <Paper withBorder radius="lg" p="md">
        <DownloadMyData />
      </Paper>

      {!ofCompany && (
        <Paper withBorder radius="lg" p="md">
          <SettingRow
            title={tr("account.delete.title")}
            action={
              <Button
                color="red"
                variant="light"
                onClick={() => {
                  // Another tab may have made a company, which goes with the account
                  reload();
                  setConfirming(true);
                }}
              >
                {tr("account.delete.open")}
              </Button>
            }
          >
            {tr(ownsCompany ? "company.deleteDescription" : "account.delete.description")}
          </SettingRow>
        </Paper>
      )}

      <Modal
        opened={confirming}
        onClose={() => setConfirming(false)}
        title={tr("account.delete.title")}
      >
        {/* Mounted only while open, so a typed password is not kept */}
        <DeleteAccountForm
          email={me?.email}
          ownsCompany={ownsCompany}
          noPassword={noPassword}
          checking={checking}
          onRetry={reload}
          onCancel={() => setConfirming(false)}
        />
      </Modal>
    </Stack>
  );
}

function ChangePasswordForm({ email, onClose }: { email?: string; onClose: () => void }) {
  const { tr } = useProfileT();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [repeat, setRepeat] = useState("");
  const [problem, setProblem] = useState<{
    field: "current" | "next" | "repeat";
    message: string;
  }>();
  const [saving, setSaving] = useState(false);
  const [attempted, setAttempted] = useState(false);
  const nextInput = useRef<HTMLInputElement>(null);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setAttempted(true);
    if (!meetsPasswordRequirements(next)) {
      setProblem(undefined);
      nextInput.current?.focus();
      return;
    }
    if (isPasswordTooLong(next)) {
      return setProblem({ field: "next", message: "authCard.errorPasswordTooLong" });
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
      onClose();
      notifications.show({ color: "green", message: tr("account.password.done") });
    } catch (error) {
      setProblem({ field: "current", message: passwordProblemOf(error, "password") });
    } finally {
      setSaving(false);
    }
  };
  const errorOf = (field: "current" | "next" | "repeat") =>
    problem?.field === field && tr(problem.message);

  return (
    <form onSubmit={(event) => void submit(event)}>
      <Stack gap="sm">
        <Text size="sm">{tr("account.password.description")}</Text>
        <AccountEmailField email={email} />
        <PasswordInput
          label={tr("account.password.current")}
          name="current-password"
          autoComplete="current-password"
          autoFocus
          value={current}
          onChange={(event) => setCurrent(event.currentTarget.value)}
          error={errorOf("current")}
        />
        <PasswordInput
          label={tr("account.password.new")}
          ref={nextInput}
          description={<PasswordHint password={next} attempted={attempted} />}
          inputWrapperOrder={["label", "input", "description", "error"]}
          name="new-password"
          autoComplete="new-password"
          value={next}
          onChange={(event) => setNext(event.currentTarget.value)}
          error={errorOf("next") || (attempted && !meetsPasswordRequirements(next))}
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
          <Button variant="subtle" disabled={saving} onClick={onClose}>
            {tr("account.email.cancel")}
          </Button>
        </Group>
      </Stack>
    </form>
  );
}
