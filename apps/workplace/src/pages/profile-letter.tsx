import { useCallback, useEffect, useState } from "react";
import { Link, Navigate, useLocation, useNavigate, useParams } from "react-router";
import { Alert, Anchor, Button, Loader, Paper, Stack, Text, Title } from "@mantine/core";
import { modals } from "@mantine/modals";
import { notifications } from "@mantine/notifications";
import { ArrowLeft } from "lucide-react";
import { LettersService, ProfileDataService } from "@repo/api-client";
import { PageLoader } from "../components/page-loader";
import { usePageTitle } from "../features/page-title/use-page-title";
import { statusOf } from "../features/profile-data/api";
import { useProfileT } from "../features/profile-data/i18n";
import { LetterEditor } from "../features/tailoring/components/letter-editor";
import { VacancyForm, type Asked } from "../features/tailoring/components/vacancy-form";
import { projectOf } from "../features/tailoring/model/edits";
import { openedBy, shownOf, type Letter, type Letters, type Opened } from "../features/tailoring/model/letter";
import {
  jobProblemOf,
  limitProblemOf,
  tailoringProblemOf,
  type TailoringProblem,
} from "../features/tailoring/model/tailoring-problem";
import { useLastVacancy } from "../features/tailoring/use-last-vacancy";
import { useProblemText } from "../features/tailoring/use-problem-text";
import { useUnsavedChanges } from "../features/unsaved/use-unsaved-changes";
import { vacancyOf } from "../features/vacancies/model";
import { useAsking } from "../features/waiting/use-asking";
import { useWaitNotice } from "../features/waiting/use-wait-notice";
import { useSeen } from "../features/waiting-results/waiting-results-context";

const POLL_MS = 2_000;
const NOTHING_ASKED: Asked = { vacancy: "", wishes: "" };

/** Another profile is another page. */
export function ProfileLetterPage() {
  const { id = "" } = useParams();
  return <ProfileLetter key={id} id={id} />;
}

/** The cover letters for a profile: asks for one, then it is read, changed and copied. */
function ProfileLetter({ id }: { id: string }) {
  const { tr, locale } = useProfileT();
  usePageTitle(tr("letter.title"));
  const { state } = useLocation();
  const navigate = useNavigate();
  const problemText = useProblemText("letter");
  const [title, setTitle] = useState<string>();
  const [letters, setLetters] = useState<Letters>();
  const [loadError, setLoadError] = useState<"notFound" | "failed">();
  const [opened, setOpened] = useState<Opened>(() => openedBy(state));
  const [texts, setTexts] = useState<Record<string, Letter>>({});
  /** What was typed into letters and is not saved. */
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [asked, setAsked] = useState(NOTHING_ASKED);
  /** The one of the list of vacancies the form was opened for, until it is sent. */
  const [vacancyId, setVacancyId] = useState(() => vacancyOf(state));
  const [problem, setProblem] = useState<TailoringProblem>();
  const [busy, setBusy] = useState<"send" | "save">();

  const shown = letters && shownOf(letters.items, opened);
  const waiting = shown?.step === "waiting" ? shown.job : undefined;
  const letterId = shown?.step === "letter" ? shown.id : undefined;
  const letter = letterId === undefined ? undefined : texts[letterId];
  const notice = useWaitNotice(waiting);
  const last = letters?.items[0];
  useSeen(last && !waiting ? [last.id] : []);

  const loadLetters = useCallback(async () => setLetters(await LettersService.lettersControllerOf(id)), [id]);
  useAsking(waiting !== undefined, loadLetters, POLL_MS);

  useEffect(() => {
    void (async () => {
      try {
        const [profile] = await Promise.all([ProfileDataService.profileDataControllerFindOne(id), loadLetters()]);
        setTitle(profile.title);
      } catch (error) {
        setLoadError(statusOf(error) === 404 ? "notFound" : "failed");
      }
    })();
  }, [id, loadLetters]);

  useEffect(() => {
    if (letterId === undefined || letter) return;
    LettersService.lettersControllerLetter(letterId).then(
      (loaded) => setTexts((current) => ({ ...current, [loaded.id]: loaded })),
      () => setLoadError("failed"),
    );
  }, [letterId, letter]);

  const lastVacancy = useLastVacancy(shown?.step === "form", vacancyId);
  useEffect(() => {
    if (lastVacancy) setAsked((current) => (current.vacancy ? current : { ...current, vacancy: lastVacancy }));
  }, [lastVacancy]);

  const unsaved = Object.entries(drafts).some(([draftId, text]) => texts[draftId]?.text !== text);
  const typed = asked.wishes.trim() !== "" || (asked.vacancy.trim() !== "" && asked.vacancy !== lastVacancy);
  useUnsavedChanges(unsaved || (shown?.step === "form" && typed));

  /** What opens starts at its top, while the button for it was far below. */
  const open = (next: Opened) => {
    setOpened(next);
    window.scrollTo({ top: 0 });
  };

  const send = async () => {
    setBusy("send");
    setProblem(undefined);
    try {
      const vacancy = asked.vacancy.trim();
      const wishes = asked.wishes.trim();
      setLetters(await LettersService.lettersControllerAdd({ profileId: id, vacancy, wishes }));
      setOpened(undefined);
      // The vacancy stays for another try or another letter
      setAsked({ vacancy, wishes });
      setVacancyId(undefined);
      // A reload must not open the form again
      navigate(`/profiles/${id}/letter`, { replace: true, state: null });
    } catch (error) {
      setProblem(tailoringProblemOf(error));
      await loadLetters().catch(() => {});
    } finally {
      setBusy(undefined);
    }
  };

  const save = async () => {
    if (letterId === undefined) return;
    const text = drafts[letterId];
    if (text === undefined) return;
    setBusy("save");
    try {
      const saved = await LettersService.lettersControllerChange(letterId, { text });
      setTexts((current) => ({ ...current, [saved.id]: saved }));
      notifications.show({ color: "green", message: tr("letter.saved") });
    } catch {
      notifications.show({ color: "red", message: tr("letter.saveFailed") });
    } finally {
      setBusy(undefined);
    }
  };

  const remove = async (removedId: string) => {
    try {
      await LettersService.lettersControllerDismiss(removedId);
    } catch (error) {
      // Gone already, in another tab
      if (statusOf(error) !== 404) {
        notifications.show({ color: "red", message: tr("letter.deleteFailed") });
        return;
      }
    }
    setDrafts((current) => Object.fromEntries(Object.entries(current).filter(([draftId]) => draftId !== removedId)));
    setOpened(undefined);
    setLetters((current) => current && { ...current, items: current.items.filter((item) => item.id !== removedId) });
  };

  const onDelete = (removedId: string) =>
    modals.openConfirmModal({
      title: tr("letter.deleteTitle"),
      children: <Text size="sm">{tr("letter.deleteText")}</Text>,
      labels: { confirm: tr("letter.delete"), cancel: tr("profiles.cancel") },
      confirmProps: { color: "red" },
      onConfirm: () => void remove(removedId),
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
    if (!letters || !shown || (letterId !== undefined && !letter)) {
      return (
        <PageLoader />
      );
    }
    if (shown.step === "waiting") {
      return (
        <Paper withBorder radius="lg" p="lg">
          <Stack align="center" gap="sm" role="status">
            <Loader />
            <Text ta="center">{tr(notice === undefined ? "letter.writing" : "letter.waiting")}</Text>
            {notice !== undefined && (
              <Text size="sm" ta="center">
                {notice === 0 ? tr("resumeEditor.pdfUnderMinute") : tr("resumeEditor.pdfMinutes", { minutes: notice })}
              </Text>
            )}
            <Text size="sm" c="dimmed" ta="center">
              {tr("letter.canLeave")}
            </Text>
          </Stack>
        </Paper>
      );
    }
    if (shown.step === "letter") {
      return (
        letter && (
          <LetterEditor
            key={letter.id}
            letter={letter}
            text={drafts[letter.id] ?? letter.text}
            onText={(text) => setDrafts((current) => ({ ...current, [letter.id]: text }))}
            saving={busy === "save"}
            onSave={() => void save()}
            onAnother={() => open("form")}
            onDelete={() => onDelete(letter.id)}
          />
        )
      );
    }
    const failure = !problem && shown.failed ? jobProblemOf(shown.failed) : undefined;
    const written = letters.items.find(({ status }) => status === "DONE");
    return (
      <VacancyForm
        texts="letter"
        value={asked}
        onChange={setAsked}
        status={letters}
        failure={failure && problemText(failure)}
        problem={problem && problemText(problem)}
        refusal={letters.refusal && problemText(limitProblemOf(letters.refusal))}
        sending={busy === "send"}
        onSend={() => void send()}
        onCancel={written && (() => open({ id: written.id }))}
        onClear={
          !vacancyId && asked.vacancy && asked.vacancy === lastVacancy ? () => setAsked({ ...asked, vacancy: "" }) : undefined
        }
      />
    );
  };

  if (letters && !letters.enabled && letters.items.length === 0) return <Navigate to={`/profiles/${id}`} replace />;

  const others = letters?.items.filter(({ id: itemId, status }) => status === "DONE" && itemId !== letterId) ?? [];
  const date = new Intl.DateTimeFormat(locale, { dateStyle: "medium" });

  return (
    <Stack gap="lg" maw={900}>
      <div>
        <Anchor component={Link} to={`/profiles/${id}`} size="sm" c="dimmed">
          <span className="inline-flex items-center gap-1">
            <ArrowLeft className="size-4" />
            {title ?? tr("profileEditor.back")}
          </span>
        </Anchor>
        <Title order={1} size="h2" mt="xs">
          {tr("letter.title")}
        </Title>
        <Text c="dimmed" mt={4}>
          {tr("letter.description")}
        </Text>
      </div>
      {step()}
      {!loadError && !waiting && others.length > 0 && (
        <section>
          <Title order={2} size="h5">
            {tr("letter.others")}
          </Title>
          <Text size="sm" c="dimmed">
            {tr("letter.othersHint")}
          </Text>
          <ul className="mt-2 space-y-1">
            {others.map((item) => (
              <li key={item.id}>
                <Anchor
                  component="button"
                  type="button"
                  size="sm"
                  ta="left"
                  className="[overflow-wrap:anywhere] pointer-coarse:min-h-10"
                  onClick={() => open({ id: item.id })}
                >
                  {projectOf({ title: item.title ?? "", company: item.company ?? "" }) || tr("letter.untitled")},{" "}
                  {date.format(new Date(item.createdAt))}
                </Anchor>
              </li>
            ))}
          </ul>
        </section>
      )}
    </Stack>
  );
}
