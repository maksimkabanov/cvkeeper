import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Link, Navigate, useLocation, useNavigate, useParams } from "react-router";
import { Alert, Anchor, Button, Group, Loader, Paper, Stack, Text, Title } from "@mantine/core";
import { modals } from "@mantine/modals";
import { notifications } from "@mantine/notifications";
import { ArrowLeft } from "lucide-react";
import { ProfileDataService, ProfileDraftsService, TailoringService, VacanciesService } from "@repo/api-client";
import { PageLoader } from "../components/page-loader";
import { offeredPath } from "../features/company/offered-profiles";
import { useCompany } from "../features/company/use-company";
import { keepAnswers } from "../features/experience/keep-answers";
import { usePageTitle } from "../features/page-title/use-page-title";
import { MoreUses } from "../features/plans/components/more-uses";
import { usePlanOffer } from "../features/plans/offer-context";
import { preferenceOf } from "../features/preferences/preferences";
import { useNameLimit } from "../features/name-limit/name-limit-context";
import { nameLimitOf, profileLimitOf, statusOf, validationMessages } from "../features/profile-data/api";
import { useNameDialog } from "../features/profile-data/components/name-dialog";
import { useProfileT } from "../features/profile-data/i18n";
import { cleanResume } from "../features/profile-data/model/document";
import { projectSchema } from "../features/profile-data/model/schema";
import type { JsonResume, ProfileData } from "../features/profile-data/model/types";
import { sharedProfiles } from "../features/resume-links/shared-profiles";
import { useHasSkills } from "../features/skills/use-has-skills";
import { Suggestions } from "../features/tailoring/components/suggestions";
import { WordAnswers } from "../features/tailoring/components/word-answers";
import { VacancyForm, type Asked } from "../features/tailoring/components/vacancy-form";
import { applyAnswers, hasOpenAnswer, type Answer, type Answers } from "../features/tailoring/model/answers";
import {
  applyEdits,
  arrange,
  hasOpenDraft,
  projectOf,
  type Decision,
  type Decisions,
  type Drafts,
  type Tailoring,
} from "../features/tailoring/model/edits";
import {
  jobProblemOf,
  limitProblemOf,
  tailoringProblemOf,
  type TailoringProblem,
  type TailoringStatus,
} from "../features/tailoring/model/tailoring-problem";
import { answersToWord, wordedAnswers } from "../features/tailoring/model/wording";
import { ASKS_FOR_LETTER } from "../features/tailoring/model/letter";
import { useLastVacancy } from "../features/tailoring/use-last-vacancy";
import { useProblemText } from "../features/tailoring/use-problem-text";
import { useUnsavedChanges } from "../features/unsaved/use-unsaved-changes";
import { vacancyOf } from "../features/vacancies/model";
import { useAsking } from "../features/waiting/use-asking";
import { useSeen } from "../features/waiting-results/waiting-results-context";
import { isActive, useWaitNotice } from "../features/waiting/use-wait-notice";

const POLL_MS = 2_000;
const NOTHING_ASKED: Asked = { vacancy: "", wishes: "" };

/** Another profile is another page. */
export function ProfileTailorPage() {
  const { id = "" } = useParams();
  return <ProfileTailor key={id} id={id} />;
}

/** Suggests edits of a profile for a vacancy; nothing changes until the user has accepted and saved them. */
function ProfileTailor({ id }: { id: string }) {
  const { tr, locale } = useProfileT();
  usePageTitle(tr("tailor.title"));
  const navigate = useNavigate();
  const { state } = useLocation();
  const { offerPlans } = usePlanOffer();
  const problemText = useProblemText();
  const { tellNameLimit } = useNameLimit();
  const { ask: askNames, dialog: nameDialog } = useNameDialog();
  const { mayEdit } = useCompany();
  const hasHistory = useHasSkills();
  const [profile, setProfile] = useState<ProfileData>();
  const [status, setStatus] = useState<TailoringStatus>();
  const [loadError, setLoadError] = useState<"notFound" | "failed">();
  /** The edits with the job they are of. */
  const [ready, setReady] = useState<{ jobId: string; tailoring: Tailoring }>();
  const [decisions, setDecisions] = useState<Decisions>({});
  const [drafts, setDrafts] = useState<Drafts>({});
  const [answers, setAnswers] = useState<Answers>({});
  const [asked, setAsked] = useState(NOTHING_ASKED);
  /** The one of the list of vacancies the form was opened for, until it is sent. */
  const [vacancyId, setVacancyId] = useState(() => vacancyOf(state));
  /** The form is open over edits that are there. */
  const [askingAgain, setAskingAgain] = useState(vacancyId !== undefined);
  /** The texts stay until the edits are there, for another try. */
  const sent = useRef(false);
  const [problem, setProblem] = useState<TailoringProblem>();
  const [wordProblem, setWordProblem] = useState<TailoringProblem>();
  const [busy, setBusy] = useState<"send" | "save" | "word">();

  const job = status?.job;
  const active = isActive(job);
  const notice = useWaitNotice(job);
  const doneId = job?.status === "DONE" ? job.id : undefined;

  // Not over edits that are there: another vacancy is asked for then
  // The vacancy this resume was picked for, whose first edits are paid for
  const coveredId = status?.coveredVacancyId;
  const startsWith = vacancyId ?? coveredId;
  const lastVacancy = useLastVacancy(
    status !== undefined && (startsWith !== undefined || !job || job.status === "FAILED"),
    startsWith,
  );
  const isCovered =
    coveredId !== undefined && coveredId === startsWith && lastVacancy !== undefined && asked.vacancy.trim() === lastVacancy.trim();
  useEffect(() => {
    if (lastVacancy) setAsked((current) => (current.vacancy ? current : { ...current, vacancy: lastVacancy }));
  }, [lastVacancy]);

  const loadStatus = useCallback(async () => {
    const loaded = await TailoringService.tailoringControllerStatus(id);
    setStatus(loaded);
  }, [id]);

  const loadProfile = useCallback(async () => {
    const loaded = await ProfileDataService.profileDataControllerFindOne(id);
    setProfile(loaded);
    return loaded;
  }, [id]);

  const load = useCallback(async () => {
    try {
      await Promise.all([loadProfile(), loadStatus()]);
    } catch (error) {
      setLoadError(statusOf(error) === 404 ? "notFound" : "failed");
    }
  }, [loadProfile, loadStatus]);

  useEffect(() => void load(), [load]);

  useAsking(active, loadStatus, POLL_MS);
  useSeen(job && !active ? [job.id] : []);

  useEffect(() => {
    if (!doneId) return;
    let cancelled = false;
    void (async () => {
      try {
        // The profile too: it may have been saved in another tab while the user waited
        const [tailoring] = await Promise.all([
          TailoringService.tailoringControllerResult(doneId),
          loadProfile(),
        ]);
        if (cancelled) return;
        setReady({ jobId: doneId, tailoring });
        if (sent.current) setAsked(NOTHING_ASKED);
        sent.current = false;
      } catch {
        if (!cancelled) setLoadError("failed");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [doneId, loadProfile]);

  const tailoring = ready && ready.jobId === doneId ? ready.tailoring : undefined;
  const wording = tailoring?.wording;
  const wordingActive = isActive(wording);
  const wordNotice = useWaitNotice(
    useMemo(() => (doneId && wording ? { id: doneId, ...wording } : undefined), [doneId, wording]),
  );

  const loadTailoring = useCallback(async (jobId: string) => {
    const loaded = await TailoringService.tailoringControllerResult(jobId);
    setReady((current) => (current?.jobId === jobId ? { jobId, tailoring: loaded } : current));
  }, []);

  useAsking(wordingActive, async () => doneId && loadTailoring(doneId), POLL_MS);

  const changed = profile !== undefined && tailoring !== undefined && profile.updatedAt !== tailoring.profileUpdatedAt;
  const edited =
    profile && tailoring
      ? applyEdits(profile.content as JsonResume, tailoring.edits, decisions, changed)
      : undefined;
  // The answers name their places by number, so lists change their order only when saving
  const applied = edited && applyAnswers(edited.content, answers);
  const count = (edited?.count ?? 0) + (applied?.count ?? 0);
  const typing =
    profile && tailoring
      ? hasOpenDraft(profile.content as JsonResume, tailoring.edits, drafts, changed) ||
        (edited !== undefined && hasOpenAnswer(edited.content, answers))
      : false;

  useUnsavedChanges(!active && (count > 0 || Object.keys(decisions).length > 0 || typing || (asked.vacancy.trim() !== "" && asked.vacancy !== lastVacancy)));

  const send = async () => {
    setBusy("send");
    setProblem(undefined);
    try {
      // The latest version: it may have been saved in another tab since this page opened
      const { updatedAt } = await loadProfile();
      setStatus(
        await TailoringService.tailoringControllerAdd({
          profileId: id,
          updatedAt,
          vacancy: asked.vacancy.trim(),
          wishes: asked.wishes.trim(),
          language: locale,
        }),
      );
      setDecisions({});
      setDrafts({});
      setAnswers({});
      setWordProblem(undefined);
      setAskingAgain(false);
      sent.current = true;
      setVacancyId(undefined);
      // A reload must not open the form over the new edits
      navigate(`/profiles/${id}/tailor`, { replace: true, state: null });
    } catch (error) {
      setProblem(tailoringProblemOf(error));
      await loadStatus().catch(() => {});
    } finally {
      setBusy(undefined);
    }
  };

  /** What is stored: the accepted edits and the answers, in the accepted order. */
  const contentToSave = (current: ProfileData, { edits }: Tailoring, content: JsonResume) =>
    cleanResume(arrange(content, current.content as JsonResume, edits, decisions, changed));

  const toWord = profile ? answersToWord(profile.content as JsonResume, answers) : [];

  /** The answers stay as they are: a text of the model is only offered beside them. */
  const word = async () => {
    if (!profile || !doneId || busy) return;
    setBusy("word");
    setWordProblem(undefined);
    try {
      const { updatedAt } = profile;
      const loaded = await TailoringService.tailoringControllerWord(doneId, { updatedAt, answers: toWord });
      setReady({ jobId: doneId, tailoring: loaded });
    } catch (error) {
      if (statusOf(error) === 409) {
        // Saved, or asked for, in another tab: show what is there now
        await Promise.all([loadProfile(), loadTailoring(doneId)]).catch(() => {});
      } else {
        setWordProblem(tailoringProblemOf(error));
      }
    } finally {
      setBusy(undefined);
    }
  };

  /** Nothing is lost by leaving: the edits are stored in what opens. */
  const leaveTo = (path: string) => {
    flushSync(() => {
      setDecisions({});
      setDrafts({});
      setAnswers({});
      setAsked(NOTHING_ASKED);
    });
    navigate(path);
  };

  /** Only for the list of vacancies: what is saved stays saved without it. */
  const rememberSaved = async (profileId: string) => {
    if (!tailoring?.vacancyId) return;
    await VacanciesService.vacanciesControllerAddProfile(tailoring.vacancyId, profileId).catch(() => {});
  };

  /** Nobody waits for it: the resume is saved by then. */
  const rememberAnswers = async () => {
    if (!hasHistory || !edited || Object.keys(answers).length === 0) return;
    const outcome = await keepAnswers(edited.content, answers);
    if (outcome === "nothing") return;
    const isKept = outcome === "kept";
    notifications.show({ color: isKept ? "green" : "yellow", message: tr(isKept ? "tailor.answersKept" : "tailor.answersNotKept") });
  };

  const saveCopy = async () => {
    if (!profile || !tailoring || !applied) return;
    let createdId: string | undefined;
    await askNames({
      heading: tr(mayEdit ? "tailor.saveCopy" : "company.employeeTailoring.save"),
      confirm: tr("profiles.create"),
      title: profile.title,
      newFor: profile.employeeId ?? null,
      // It names the vacancy, which the company is not to learn of from an employee's profile
      project: mayEdit ? projectOf(tailoring.vacancy, projectSchema.maxLength) : "",
      employeeId: profile.employeeId ?? null,
      submit: async (names) => {
        try {
          const content = contentToSave(profile, tailoring, applied.content);
          // The profile is the company's: an employee offers it another one
          const created = mayEdit
            ? await ProfileDataService.profileDataControllerCreate({ ...names, content, look: profile.look ?? undefined })
            : await ProfileDraftsService.profileDraftsControllerCreate({
                title: names.title,
                project: names.project,
                content,
                basedOnId: profile.id,
              });
          createdId = created.id;
          return undefined;
        } catch (error) {
          if (!mayEdit && statusOf(error) === 409) return tr("company.offered.tooMany");
          const nameLimit = nameLimitOf(error);
          if (nameLimit !== undefined) return tellNameLimit(nameLimit, "save");
          const limit = profileLimitOf(error);
          if (limit === undefined) return validationMessages(error).join("\n") || tr("profileEditor.saveFailed");
          const reason = tr("tailor.copyLimit", { limit });
          offerPlans("PROFILES", reason);
          return reason;
        }
      },
    });
    if (createdId === undefined) return;
    void rememberAnswers();
    // The company is not to learn of the vacancy of an employee
    if (mayEdit) await rememberSaved(createdId);
    notifications.show({
      color: "green",
      message: tr(mayEdit ? "tailor.saved" : "company.employeeTailoring.saved"),
    });
    leaveTo(mayEdit ? `/profiles/${createdId}` : offeredPath(createdId));
  };

  const saveOver = async () => {
    if (!profile || !tailoring || !applied) return;
    setBusy("save");
    try {
      await ProfileDataService.profileDataControllerUpdate(profile.id, {
        content: contentToSave(profile, tailoring, applied.content),
        updatedAt: profile.updatedAt,
      });
    } catch (error) {
      setBusy(undefined);
      const nameLimit = nameLimitOf(error);
      if (nameLimit !== undefined) {
        tellNameLimit(nameLimit, "save");
      } else if (statusOf(error) === 409) {
        // The cards show which edits still fit the version that is stored now
        await loadProfile().catch(() => {});
        notifications.show({ color: "yellow", message: tr("tailor.changed") });
      } else {
        const message = validationMessages(error).join("\n") || tr("profileEditor.saveFailed");
        notifications.show({ color: "red", message });
      }
      return;
    }
    void rememberAnswers();
    await rememberSaved(profile.id);
    // Made for the version that is gone; they expire by themselves too
    if (doneId) await TailoringService.tailoringControllerDismiss(doneId).catch(() => {});
    notifications.show({ color: "green", message: tr("tailor.saved") });
    leaveTo(`/profiles/${profile.id}`);
  };

  /** Asks first when the employee or readers of the shared profile would see the change at once. */
  const onSaveOver = async () => {
    if (!profile || busy) return;
    const seenByEmployee = Boolean(profile.employeeId) && profile.visibility === "SHARED_WITH_EMPLOYEE";
    let readers: "yes" | "no" | "unknown" = "no";
    if (preferenceOf("warnAboutReaders")) {
      setBusy("save");
      const shared = await sharedProfiles([profile.id]);
      setBusy(undefined);
      if (shared === "signedOut") return;
      readers = !shared ? "unknown" : shared.some(({ opens }) => opens) ? "yes" : "no";
    }
    if (!seenByEmployee && readers === "no") return saveOver();
    modals.openConfirmModal({
      title: tr(
        seenByEmployee
          ? "company.sharing.tailorTitle"
          : readers === "yes"
            ? "share.replace.title"
            : "share.unknown.title",
      ),
      children: (
        <Stack gap="sm" className="[overflow-wrap:anywhere]">
          {seenByEmployee && <Text size="sm">{tr("company.sharing.tailorText")}</Text>}
          {readers !== "no" && (
            <Text size="sm">
              {readers === "yes" ? tr("share.replace.text", { titles: profile.title }) : tr("share.unknown.text")}
            </Text>
          )}
        </Stack>
      ),
      labels: { confirm: tr("tailor.saveOver"), cancel: tr("profiles.cancel") },
      onConfirm: () => void saveOver(),
    });
  };

  const decide = (index: number, decision?: Decision) =>
    setDecisions((current) => {
      const next = { ...current };
      if (decision) next[index] = decision;
      else delete next[index];
      return next;
    });

  const type = (index: number, draft?: string) =>
    setDrafts((current) => {
      const next = { ...current };
      if (draft === undefined) delete next[index];
      else next[index] = draft;
      return next;
    });

  const answer = (requirementId: string, next?: Answer) =>
    setAnswers((current) => {
      const answered = { ...current };
      if (next) answered[requirementId] = next;
      else delete answered[requirementId];
      return answered;
    });

  const step = () => {
    if (loadError) {
      return (
        <Alert color={loadError === "notFound" ? "yellow" : "red"} title={tr(`profileEditor.${loadError}`)}>
          {loadError === "failed" && (
            <Button size="xs" variant="light" color="red" onClick={() => window.location.reload()}>
              {tr("profiles.retry")}
            </Button>
          )}
        </Alert>
      );
    }
    if (!profile || !status || (doneId && !tailoring)) {
      return (
        <PageLoader />
      );
    }
    if (active) {
      return (
        <Paper withBorder radius="lg" p="lg">
          <Stack align="center" gap="sm" role="status">
            <Loader />
            <Text ta="center">{tr(notice === undefined ? "tailor.reading" : "tailor.waiting")}</Text>
            {notice !== undefined && (
              <Text size="sm" ta="center">
                {notice === 0
                  ? tr("resumeEditor.pdfUnderMinute")
                  : tr("resumeEditor.pdfMinutes", { minutes: notice })}
              </Text>
            )}
            <Text size="sm" c="dimmed" ta="center">
              {tr("tailor.canLeave")}
            </Text>
          </Stack>
        </Paper>
      );
    }
    if (tailoring && !askingAgain) {
      return (
        <>
          <Suggestions
            profileId={id}
            content={profile.content as JsonResume}
            tailoring={tailoring}
            changed={changed}
            decisions={decisions}
            onDecide={decide}
            drafts={drafts}
            onDraft={type}
            answers={answers}
            onAnswer={answer}
            keepsAnswers={hasHistory}
            worded={wordedAnswers(profile.content as JsonResume, wording, profile.updatedAt)}
            wordAction={
              <WordAnswers
                wording={wording}
                count={toWord.length}
                typing={hasOpenAnswer(profile.content as JsonResume, answers)}
                notice={wordNotice}
                problem={wordProblem && problemText(wordProblem)}
                sending={busy === "word"}
                disabled={busy !== undefined || !status.enabled}
                onWord={() => void word()}
              />
            }
            disabled={busy !== undefined}
            action={
              <Group gap="xs">
                <Button size="sm" variant="default" onClick={() => setAskingAgain(true)}>
                  {tr("tailor.another")}
                </Button>
                {mayEdit && (
                  <Button size="sm" variant="default" component={Link} to={`/profiles/${id}/letter`} state={ASKS_FOR_LETTER}>
                    {tr("letter.write")}
                  </Button>
                )}
              </Group>
            }
          />
          {(tailoring.edits.length > 0 || Object.keys(answers).length > 0) && (
            <div className="sticky bottom-0 border-t border-border/60 bg-background py-3 pr-12">
              <Group justify="space-between" gap="sm">
                <Text size="sm" c="dimmed" role="status">
                  {typing ? tr("tailor.finishFirst") : tr("tailor.chosen", { count, total: tailoring.edits.length + (applied?.count ?? 0) })}
                </Text>
                {/* Narrow enough for one line on a phone */}
                <Group gap="xs">
                  <Button px="sm" onClick={() => void saveCopy()} disabled={count === 0 || typing || busy !== undefined}>
                    {tr(mayEdit ? "tailor.saveCopy" : "company.employeeTailoring.save")}
                  </Button>
                  {mayEdit && (
                    <Button
                      px="sm"
                      variant="default"
                      onClick={() => void onSaveOver()}
                      loading={busy === "save"}
                      disabled={count === 0 || typing}
                    >
                      {tr("tailor.saveOver")}
                    </Button>
                  )}
                </Group>
              </Group>
            </div>
          )}
        </>
      );
    }
    const failure = !problem && job?.status === "FAILED" ? jobProblemOf(job) : undefined;
    const refusal = isCovered ? undefined : status.refusal && limitProblemOf(status.refusal);
    return (
      <VacancyForm
        value={asked}
        onChange={setAsked}
        status={status}
        failure={failure && problemText(failure)}
        problem={problem && problemText(problem)}
        refusal={refusal && problemText(refusal)}
        raise={mayEdit && refusal?.key === "limit" && <MoreUses reason={problemText(refusal)} />}
        covered={isCovered ? tr("tailor.covered") : undefined}
        sending={busy === "send"}
        onSend={() => void send()}
        onCancel={tailoring && (() => setAskingAgain(false))}
        onClear={!tailoring && !vacancyId && lastVacancy && asked.vacancy === lastVacancy ? () => setAsked(NOTHING_ASKED) : undefined}
      />
    );
  };

  if (status && !status.enabled && !job) return <Navigate to={`/profiles/${id}`} replace />;

  return (
    <Stack gap="lg" maw={900}>
      {nameDialog}
      <div>
        <Anchor component={Link} to={`/profiles/${id}`} size="sm" c="dimmed">
          <span className="inline-flex items-center gap-1">
            <ArrowLeft className="size-4" />
            {profile?.title ?? tr("profileEditor.back")}
          </span>
        </Anchor>
        <Title order={1} size="h2" mt="xs">
          {tr("tailor.title")}
        </Title>
        <Text c="dimmed" mt={4}>
          {tr("tailor.description")}
        </Text>
        {!mayEdit && (
          <Text size="sm" mt={4}>
            {tr("company.employeeTailoring.employeeHint")}
          </Text>
        )}
      </div>
      {step()}
    </Stack>
  );
}
