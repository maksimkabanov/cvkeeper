import { useCallback, useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { useHref } from "react-router-dom";
import {
  Alert,
  Button,
  Center,
  Checkbox,
  Group,
  List,
  Loader,
  Paper,
  PasswordInput,
  Stack,
  Text,
  Title,
} from "@mantine/core";
import { AuthService } from "@repo/api-client";
import { LegalNotice } from "@repo/ui/components/auth-card";
import { PasswordHint } from "@repo/ui/components/password-hint";
import { isPasswordTooLong, meetsPasswordRequirements } from "@repo/ui/lib/password";
import { AccountEmailField } from "../features/account/account-email-field";
import { AUTH_PATHS } from "../features/account/auth-pages";
import { joinProblemOf, type JoinProblem } from "../features/company/join-problem";
import { usePageTitle } from "../features/page-title/use-page-title";
import { flushPreferences, forgetPreferences, loadPreferences, setPreference } from "../features/preferences/preferences";
import { useProfileT } from "../features/profile-data/i18n";

type Invitation = Awaited<ReturnType<typeof AuthService.companyInvitationsControllerFind>>;

/** The whole app starts anew: another account may have been open. */
function useOpen(path: string): () => void {
  const address = useHref(path);
  return () => window.location.replace(address);
}

/**
 * The invitation of a company to an account that belongs to it, for a visitor and for who is signed in to another account
 * (`signedInAs`). Nothing is made before the person has read whose the account will be and confirmed it.
 */
export function JoinPage({ code, signedInAs }: { code: string; signedInAs: string | undefined }) {
  const { tr } = useProfileT();
  const [invitation, setInvitation] = useState<Invitation>();
  const [failure, setFailure] = useState<{ problem?: JoinProblem }>();

  const load = useCallback(() => {
    setFailure(undefined);
    AuthService.companyInvitationsControllerFind({ code }).then(setInvitation, (error: unknown) =>
      setFailure({ problem: joinProblemOf(error) }),
    );
  }, [code]);
  useEffect(load, [load]);

  if (failure?.problem) return <ProblemCard problem={failure.problem} />;
  if (failure) {
    return (
      <Alert color="red" title={tr("company.join.loadFailed")}>
        <Button size="xs" variant="light" color="red" onClick={load}>
          {tr("lists.retry")}
        </Button>
      </Alert>
    );
  }
  if (!invitation) {
    return (
      <Center py="xl">
        <Loader />
      </Center>
    );
  }
  return (
    <JoinForm
      code={code}
      invitation={invitation}
      signedInAs={signedInAs}
      onProblem={(problem) => setFailure({ problem })}
    />
  );
}

function JoinCard({ title, children }: { title: string; children: ReactNode }) {
  usePageTitle(title);
  return (
    <Paper withBorder radius="lg" p="lg">
      <Stack gap="md" className="wrap-anywhere">
        <Title order={1} size="h2">
          {title}
        </Title>
        {children}
      </Stack>
    </Paper>
  );
}

function ProblemCard({ problem }: { problem: JoinProblem }) {
  const { tr } = useProfileT();
  const openSignIn = useOpen(AUTH_PATHS.login);
  return (
    <JoinCard title={tr(`company.join.${problem}`)}>
      <Text role="alert">{tr(`company.join.${problem}Text`)}</Text>
      <Group>
        <Button variant="default" onClick={openSignIn}>
          {tr("plans.invitation.signIn")}
        </Button>
      </Group>
    </JoinCard>
  );
}

function JoinForm({
  code,
  invitation: { companyName: company, name, email, returning },
  signedInAs,
  onProblem,
}: {
  code: string;
  invitation: Invitation;
  signedInAs: string | undefined;
  onProblem: (problem: JoinProblem) => void;
}) {
  const { tr, locale } = useProfileT();
  const openProfiles = useOpen("/profiles");
  const [firstLocale] = useState(locale);
  const [accepted, setAccepted] = useState(false);
  const [password, setPassword] = useState("");
  const [attempted, setAttempted] = useState(false);
  const passwordInput = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState<string>();

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (busy) return;
    setAttempted(true);
    if (!meetsPasswordRequirements(password)) {
      setFailed(undefined);
      passwordInput.current?.focus();
      return;
    }
    if (isPasswordTooLong(password)) return setFailed("authCard.errorPasswordTooLong");
    setBusy(true);
    setFailed(undefined);
    try {
      await AuthService.companyInvitationsControllerAccept({ code, password });
    } catch (error) {
      setBusy(false);
      const problem = joinProblemOf(error);
      if (problem) return onProblem(problem);
      return setFailed(
        (error as { status?: number }).status === 429 ? "account.tooManyAttempts" : "company.join.failed",
      );
    }
    // As after any sign-in: a language picked here is kept, and an account without one takes that of the page
    if (signedInAs) {
      forgetPreferences();
      if (locale !== firstLocale) setPreference("language", locale);
    }
    await loadPreferences(locale);
    flushPreferences();
    openProfiles();
  };

  return (
    <JoinCard title={tr("company.join.title", { company })}>
      <Text>{tr(returning ? "company.join.returning" : "company.join.text", { company, name })}</Text>
      <Alert color="yellow" title={tr("company.join.warning")}>
        <List size="sm" spacing={6} listStyleType="disc">
          {["belongs", "delete", "email"].map((key) => (
            <List.Item key={key}>{tr(`company.join.${key}`, { company, email })}</List.Item>
          ))}
        </List>
      </Alert>
      {signedInAs && <Text size="sm">{tr("company.join.switch", { email: signedInAs })}</Text>}
      <form onSubmit={(event) => void submit(event)}>
        <Stack gap="md">
          <AccountEmailField email={email} />
          <PasswordInput
            label={tr(returning ? "account.password.new" : "authCard.passwordLabel")}
            ref={passwordInput}
            description={<PasswordHint password={password} attempted={attempted} />}
            inputWrapperOrder={["label", "input", "description", "error"]}
            error={attempted && !meetsPasswordRequirements(password)}
            name="new-password"
            autoComplete="new-password"
            value={password}
            onChange={(event) => setPassword(event.currentTarget.value)}
            readOnly={busy}
          />
          <Checkbox
            checked={accepted}
            onChange={(event) => !busy && setAccepted(event.currentTarget.checked)}
            label={tr("company.join.accept", { company })}
          />
          {failed && (
            <Alert color="red" role="alert">
              {tr(failed)}
            </Alert>
          )}
          <Button type="submit" loading={busy} disabled={!accepted || !password}>
            {tr("company.join.submit")}
          </Button>
          {!returning && <LegalNotice />}
        </Stack>
      </form>
    </JoinCard>
  );
}
