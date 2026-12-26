import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { notifications } from "@mantine/notifications";
import { Alert, Button, Center, Group, List, Loader, Paper, Stack, Text, Title } from "@mantine/core";
import { Check } from "lucide-react";
import { AuthService } from "@repo/api-client";
import { useAuth } from "../components/auth-guard";
import { isCompanyPlan } from "../features/plans/model/company-plans";
import { AUTH_PATHS } from "../features/account/auth-pages";
import { CompanyGate } from "../features/company/company-gate";
import { CREATE_COMPANY } from "../features/company/create-company";
import { useCompany } from "../features/company/use-company";
import { usePageTitle } from "../features/page-title/use-page-title";
import {
  durationText,
  invitationFeatures,
  invitationProblemOf,
  type Invitation,
  type InvitationProblem,
} from "../features/plans/model/invitation";
import { within } from "../features/preferences/preferences";
import { useNewPlan } from "../features/plans/new-plan-context";
import { useProfileT } from "../features/profile-data/i18n";
import { homeAddress } from "../language";

/** The plan is given already: its window is not worth a longer wait. */
const WINDOW_TIMEOUT_MS = 5_000;

/** What an invitation offers, with `children` to accept it, or why it is of no use, with `wayOut`. */
function InvitationCard({
  code,
  ofCompany = false,
  wayOut,
  children,
}: {
  code: string;
  ofCompany?: boolean;
  wayOut: ReactNode;
  children: ReactNode;
}) {
  const { tr } = useProfileT();
  const [invitation, setInvitation] = useState<Invitation>();
  const [failure, setFailure] = useState<{ problem?: InvitationProblem }>();

  const load = useCallback(() => {
    setFailure(undefined);
    AuthService.planInvitationsControllerPlanInvitation(code).then(setInvitation, (error: unknown) =>
      setFailure({ problem: invitationProblemOf(error) }),
    );
  }, [code]);
  useEffect(load, [load]);

  if (failure?.problem) return <ProblemCard problem={failure.problem}>{wayOut}</ProblemCard>;
  if (failure) {
    return (
      <Alert color="red" title={tr("plans.invitation.loadFailed")}>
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
  // The limits are those of the company, and no plan of a person raises them
  if (ofCompany && !isCompanyPlan(invitation.plan)) return <ProblemCard problem="company">{wayOut}</ProblemCard>;
  if (!invitation.open) return <ProblemCard problem="closed">{wayOut}</ProblemCard>;
  return <OfferCard invitation={invitation}>{children}</OfferCard>;
}

function OfferCard({ invitation, children }: { invitation: Invitation; children: ReactNode }) {
  const { tr, locale } = useProfileT();
  const plan = tr(`plans.${invitation.plan}.name`);
  const title = tr("plans.invitation.title", { plan });
  usePageTitle(title);
  const date = new Intl.DateTimeFormat(locale, { dateStyle: "long" }).format(new Date(invitation.expiresAt));
  return (
    <Paper withBorder radius="lg" p="lg">
      <Stack gap="md">
        <Title order={1} size="h2">{title}</Title>
        <Text fw={600}>
          {tr("plans.invitation.text", { plan, duration: durationText(invitation.duration, locale) })}
        </Text>
        <List spacing="xs" center icon={<Check size={16} aria-hidden />}>
          {invitationFeatures(invitation.plan, locale).map(({ key, values }) => (
            <List.Item key={key}>{tr(key, values)}</List.Item>
          ))}
        </List>
        {isCompanyPlan(invitation.plan) && <Text size="sm">{tr("plans.invitation.forCompany")}</Text>}
        <Text size="sm">{tr("plans.invitation.free")}</Text>
        <Text size="sm" c="dimmed">{tr("plans.invitation.by", { date })}</Text>
        {children}
      </Stack>
    </Paper>
  );
}

function ProblemCard({ problem, children }: { problem: InvitationProblem; children: ReactNode }) {
  const { tr } = useProfileT();
  const title = tr(`plans.invitation.${problem}`);
  usePageTitle(title);
  return (
    <Paper withBorder radius="lg" p="lg">
      <Stack gap="md">
        <Title order={1} size="h2">{title}</Title>
        <Text>{tr(`plans.invitation.${problem}Text`)}</Text>
        {children}
      </Stack>
    </Paper>
  );
}

/** For a visitor who is not signed in: the forms lead back to the invitation. */
export function InvitationWelcome({ code }: { code: string }) {
  const { tr, locale } = useProfileT();
  const state = { from: `/invitation/${code}` };
  const wayOut = (
    <Group>
      <Button component="a" href={homeAddress(locale)} variant="default">
        {tr("authCard.backToHome")}
      </Button>
    </Group>
  );
  return (
    <InvitationCard code={code} wayOut={wayOut}>
      <Text size="sm">{tr("plans.invitation.hint")}</Text>
      <Group>
        <Button component={Link} to={AUTH_PATHS.register} state={state}>
          {tr("plans.invitation.signUp")}
        </Button>
        <Button component={Link} to={AUTH_PATHS.login} state={state} variant="default">
          {tr("plans.invitation.signIn")}
        </Button>
      </Group>
    </InvitationCard>
  );
}

/** For a signed-in user, who accepts it here, once it is known whether their limits are those of a company. */
export function InvitationPage() {
  const { status } = useCompany();
  return (
    <CompanyGate allowed={status !== undefined} otherwise="/profiles">
      <AcceptInvitation />
    </CompanyGate>
  );
}

function AcceptInvitation() {
  const { code = "" } = useParams();
  const { tr } = useProfileT();
  const { ofCompany } = useAuth();
  const { status, reload } = useCompany();
  const { showNewPlan } = useNewPlan();
  const navigate = useNavigate();
  /** Who left the page while the answer was on its way is not taken from where they are. */
  const here = useRef(false);
  useEffect(() => {
    here.current = true;
    return () => {
      here.current = false;
    };
  }, []);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<{ problem?: InvitationProblem }>();

  const accept = async () => {
    setBusy(true);
    setFailure(undefined);
    let plans;
    try {
      plans = await AuthService.planInvitationsControllerAcceptPlanInvitation(code);
    } catch (error) {
      setFailure({ problem: invitationProblemOf(error) });
      setBusy(false);
      return;
    }
    if (!status?.company && plans.some(({ plan }) => isCompanyPlan(plan))) {
      // The plan is of no use before there is a company, and it lets the person make one
      reload();
      notifications.show({ color: "green", message: tr("plans.invitation.accepted") });
      if (here.current) navigate("/account", { replace: true, state: CREATE_COMPANY });
      return;
    }
    // The window tells about the plan; when it cannot now, at least that the plan is there
    if (!(await within(showNewPlan(), WINDOW_TIMEOUT_MS))) notifications.show({ color: "green", message: tr("plans.invitation.accepted") });
    if (here.current) navigate("/profiles", { replace: true });
  };

  const goOn = (
    <Group>
      <Button component={Link} to="/profiles">
        {tr("plans.invitation.toProfiles")}
      </Button>
    </Group>
  );

  return (
    <Stack maw={560}>
      {failure?.problem ? (
        <ProblemCard problem={failure.problem}>{goOn}</ProblemCard>
      ) : (
        <InvitationCard code={code} ofCompany={ofCompany || Boolean(status?.company)} wayOut={goOn}>
          {failure && <Alert color="red">{tr("plans.invitation.acceptFailed")}</Alert>}
          <Group>
            <Button loading={busy} onClick={() => void accept()}>
              {tr("plans.invitation.accept")}
            </Button>
          </Group>
        </InvitationCard>
      )}
    </Stack>
  );
}
