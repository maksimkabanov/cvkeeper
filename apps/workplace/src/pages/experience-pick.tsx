import { useEffect, useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router";
import { Anchor, Button, Loader, Paper, Stack, Text, Title } from "@mantine/core";
import { queryOptions, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { ExperienceService, PicksService } from "@repo/api-client";
import { LoadFailed } from "../components/load-failed";
import { PageLoader } from "../components/page-loader";
import { useCompany } from "../features/company/use-company";
import { offersOf } from "../features/experience/model/pick";
import { VacancyPick } from "../features/experience/vacancy-pick";
import { usePageTitle } from "../features/page-title/use-page-title";
import { MoreUses } from "../features/plans/components/more-uses";
import { useProfileT } from "../features/profile-data/i18n";
import { linkProjects } from "../features/profile-data/model/employer-projects";
import type { JsonResume } from "../features/profile-data/model/types";
import { putQueryData, whileVisible } from "../features/queries/query-changes";
import { type Asked, VacancyForm } from "../features/tailoring/components/vacancy-form";
import { jobProblemOf, limitProblemOf, tailoringProblemOf } from "../features/tailoring/model/tailoring-problem";
import { useLastVacancy } from "../features/tailoring/use-last-vacancy";
import { useProblemText } from "../features/tailoring/use-problem-text";
import { useUnsavedChanges } from "../features/unsaved/use-unsaved-changes";
import { vacancyOf } from "../features/vacancies/model";
import { PICK_ROUTE } from "../features/waiting-results/model/results";
import { useSeen } from "../features/waiting-results/waiting-results-context";
import { isActive, useWaitNotice } from "../features/waiting/use-wait-notice";

const POLL_MS = 2_000;
const NOTHING_ASKED: Asked = { vacancy: "", wishes: "" };

const statusQuery = queryOptions({
  queryKey: ["pick", "status"],
  queryFn: () => PicksService.picksControllerStatus(),
  gcTime: 0,
});

const loadHistory = async () => {
  const { content, updatedAt } = await ExperienceService.experienceControllerFind();
  // Entries saved without ids get them here, once
  return { content: linkProjects(content as JsonResume).content, version: updatedAt ?? "" };
};

const historyQuery = queryOptions({ queryKey: ["pick", "history"], queryFn: loadHistory, gcTime: 0 });

/** The picks of a request with the history as it is now. Neither changes under the person. */
const resultQuery = (id: string) =>
  queryOptions({
    queryKey: ["pick", "result", id],
    queryFn: async () => {
      const [picking, history] = await Promise.all([PicksService.picksControllerResult(id), loadHistory()]);
      return { picking, history };
    },
    gcTime: 0,
    staleTime: Infinity,
  });

/** Picks what of the history of the person suits a vacancy, and makes a resume of it. */
export function ExperiencePickPage() {
  const { tr } = useProfileT();
  usePageTitle(tr("pick.title"));
  const { status: company } = useCompany();
  // For individuals, as the history is
  if (company?.company) return <Navigate to="/profiles" replace />;

  return (
    <Stack gap="lg" maw={900}>
      <div>
        <Anchor component={Link} to="/experience" size="sm" c="dimmed">
          <span className="inline-flex items-center gap-1">
            <ArrowLeft className="size-4" />
            {tr("experience.title")}
          </span>
        </Anchor>
        <Title order={1} size="h2" mt="xs">
          {tr("pick.title")}
        </Title>
        <Text c="dimmed" mt={4}>
          {tr("pick.description")}
        </Text>
      </div>
      <Steps />
    </Stack>
  );
}

function Steps() {
  const { tr, locale } = useProfileT();
  const { state } = useLocation();
  const navigate = useNavigate();
  const client = useQueryClient();
  const problemText = useProblemText("pick");
  const [asked, setAsked] = useState(NOTHING_ASKED);
  /** The one of the list of vacancies the form was opened for, until it is sent. */
  const [vacancyId, setVacancyId] = useState(() => vacancyOf(state));
  /** The form is open over picks that are there. */
  const [askingAgain, setAskingAgain] = useState(vacancyId !== undefined);

  const { data: status, isError, refetch } = useQuery({
    ...statusQuery,
    refetchInterval: (query) => isActive(query.state.data?.job) && whileVisible(POLL_MS).refetchInterval,
    refetchOnWindowFocus: (query) => isActive(query.state.data?.job) && "always",
  });
  const job = status?.job;
  const active = isActive(job);
  const notice = useWaitNotice(job);
  const doneId = job?.status === "DONE" ? job.id : undefined;
  useSeen(job && !active ? [job.id] : []);

  const showsForm = status !== undefined && !active && (!doneId || askingAgain);
  const history = useQuery({ ...historyQuery, enabled: showsForm });
  const result = useQuery({ ...resultQuery(doneId ?? ""), enabled: doneId !== undefined });

  const lastVacancy = useLastVacancy(showsForm && (vacancyId !== undefined || !doneId), vacancyId);
  useEffect(() => {
    if (lastVacancy) setAsked((current) => (current.vacancy ? current : { ...current, vacancy: lastVacancy }));
  }, [lastVacancy]);

  const send = useMutation({
    mutationFn: async () => {
      // The latest version: it may have been saved in another tab since this page opened
      const { version } = await loadHistory();
      return PicksService.picksControllerAdd({
        updatedAt: version,
        vacancy: asked.vacancy.trim(),
        wishes: asked.wishes.trim(),
        language: locale,
      });
    },
    onSuccess: (next) => {
      putQueryData(client, statusQuery.queryKey, next);
      setAskingAgain(false);
      setVacancyId(undefined);
      // A reload must not open the form over the new picks
      navigate(PICK_ROUTE, { replace: true, state: null });
    },
    onError: () => void refetch(),
  });
  useUnsavedChanges(showsForm && !send.isPending && asked.vacancy.trim() !== "" && asked.vacancy !== lastVacancy);

  if (isError && !status) return <LoadFailed title={tr("experience.loadFailed")} onRetry={() => void refetch()} />;
  if (!status) return <PageLoader />;
  if (!status.enabled && !job) return <Navigate to="/experience" replace />;
  if (active) {
    return (
      <Paper withBorder radius="lg" p="lg">
        <Stack align="center" gap="sm" role="status">
          <Loader />
          <Text ta="center">{tr(notice === undefined ? "pick.reading" : "tailor.waiting")}</Text>
          {notice !== undefined && (
            <Text size="sm" ta="center">
              {notice === 0 ? tr("resumeEditor.pdfUnderMinute") : tr("resumeEditor.pdfMinutes", { minutes: notice })}
            </Text>
          )}
          <Text size="sm" c="dimmed" ta="center">
            {tr("pick.canLeave")}
          </Text>
        </Stack>
      </Paper>
    );
  }
  if (doneId && !askingAgain) {
    if (result.data) {
      return (
        <VacancyPick
          key={doneId}
          {...result.data}
          onAnother={() => {
            // What was sent stays only for another try
            setAsked(NOTHING_ASKED);
            setAskingAgain(true);
          }}
        />
      );
    }
    return result.isError ? (
      <LoadFailed title={tr("pick.loadFailed")} onRetry={() => void result.refetch()} />
    ) : (
      <PageLoader />
    );
  }
  if (!history.data) {
    return history.isError ? (
      <LoadFailed title={tr("experience.loadFailed")} onRetry={() => void history.refetch()} />
    ) : (
      <PageLoader />
    );
  }
  if (offersOf(history.data.content, {}).length === 0) {
    return (
      <Paper withBorder radius="lg" p="xl">
        <Stack align="center" gap="md">
          <Text ta="center" maw={520}>
            {tr("pick.empty")}
          </Text>
          <Button component={Link} to="/experience">
            {tr("pick.fill")}
          </Button>
        </Stack>
      </Paper>
    );
  }
  const refusal = status.refusal && limitProblemOf(status.refusal);
  return (
    <VacancyForm
      texts="pick"
      value={asked}
      onChange={setAsked}
      status={status}
      failure={!send.isError && job?.status === "FAILED" ? problemText(jobProblemOf(job)) : undefined}
      problem={send.isError ? problemText(tailoringProblemOf(send.error)) : undefined}
      refusal={refusal && problemText(refusal)}
      raise={refusal?.key === "limit" && <MoreUses reason={problemText(refusal)} />}
      sending={send.isPending}
      onSend={() => send.mutate()}
      onCancel={doneId ? () => setAskingAgain(false) : undefined}
      onClear={!doneId && !vacancyId && lastVacancy && asked.vacancy === lastVacancy ? () => setAsked(NOTHING_ASKED) : undefined}
      replaces={doneId && tr("pick.replaces")}
    />
  );
}
