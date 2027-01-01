import { useEffect, useState } from "react";
import { Link, Navigate, useLocation, useNavigate, useParams } from "react-router";
import { Alert, Anchor, Button, Loader, Paper, Stack, Text, Title } from "@mantine/core";
import { modals } from "@mantine/modals";
import { notifications } from "@mantine/notifications";
import { queryOptions, skipToken, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { LettersService, ProfileDataService } from "@repo/api-client";
import { PageLoader } from "../components/page-loader";
import { usePageTitle } from "../features/page-title/use-page-title";
import { MoreUses } from "../features/plans/components/more-uses";
import { statusOf } from "../features/profile-data/api";
import { useProfileT } from "../features/profile-data/i18n";
import { fetchAnew, putQueryData } from "../features/queries/query-changes";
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
import { isActive, useWaitNotice } from "../features/waiting/use-wait-notice";
import { useSeen } from "../features/waiting-results/waiting-results-context";

const POLL_MS = 2_000;
const lettersQuery = (profileId: string) =>
  queryOptions({
    queryKey: ["letters", "of", profileId],
    queryFn: (): Promise<Letters> => LettersService.lettersControllerOf(profileId),
    // The notice about the wait counts the time from every answer, also from one that says the same
    structuralSharing: false,
    // The page opens with what the list says: never with an old one
    gcTime: 0,
  });
const letterKey = (letterId: string | undefined) => ["letters", "text", letterId];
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
  const client = useQueryClient();
  const profile = useQuery({
    queryKey: ["profiles", "title", id],
    queryFn: async () => (await ProfileDataService.profileDataControllerFindOne(id)).title,
  });
  const query = lettersQuery(id);
  const { data: letters, error: lettersError } = useQuery({
    ...query,
    refetchInterval: ({ state }) => (state.data?.items.some(isActive) ? POLL_MS : false),
    refetchOnWindowFocus: ({ state }) => (state.data?.items.some(isActive) ? "always" : false),
  });
  const [opened, setOpened] = useState<Opened>(() => openedBy(state));
  /** What was typed into letters, with the text it was saved with last. */
  const [drafts, setDrafts] = useState<Record<string, { text: string; saved: string }>>({});
  const [asked, setAsked] = useState(NOTHING_ASKED);
  /** The one of the list of vacancies the form was opened for, until it is sent. */
  const [vacancyId, setVacancyId] = useState(() => vacancyOf(state));
  const [problem, setProblem] = useState<TailoringProblem>();

  const shown = letters && shownOf(letters.items, opened);
  const waiting = shown?.step === "waiting" ? shown.job : undefined;
  const letterId = shown?.step === "letter" ? shown.id : undefined;
  const { data: letter, isLoadingError: letterFailed } = useQuery({
    queryKey: letterKey(letterId),
    queryFn: letterId === undefined ? skipToken : (): Promise<Letter> => LettersService.lettersControllerLetter(letterId),
  });
  // One that fails later, while the page waits, is asked for again
  const loadError = profile.error ?? (letters ? undefined : lettersError);
  const failedAs = loadError ? (statusOf(loadError) === 404 ? "notFound" : "failed") : letterFailed ? "failed" : undefined;
  const notice = useWaitNotice(waiting);
  const last = letters?.items[0];
  useSeen(last && !waiting ? [last.id] : []);

  const lastVacancy = useLastVacancy(shown?.step === "form", vacancyId);
  useEffect(() => {
    if (lastVacancy) setAsked((current) => (current.vacancy ? current : { ...current, vacancy: lastVacancy }));
  }, [lastVacancy]);

  const unsaved = Object.values(drafts).some(({ text, saved }) => text !== saved);
  const typed = asked.wishes.trim() !== "" || (asked.vacancy.trim() !== "" && asked.vacancy !== lastVacancy);
  useUnsavedChanges(unsaved || (shown?.step === "form" && typed));

  /** What opens starts at its top, while the button for it was far below. */
  const open = (next: Opened) => {
    setOpened(next);
    window.scrollTo({ top: 0 });
  };

  const { mutate: send, isPending: sending } = useMutation({
    mutationFn: (sent: Asked) => LettersService.lettersControllerAdd({ profileId: id, ...sent }),
    onMutate: () => setProblem(undefined),
    onSuccess: (added, sent) => {
      putQueryData<Letters>(client, query.queryKey, added);
      setOpened(undefined);
      // The vacancy stays for another try or another letter
      setAsked(sent);
      setVacancyId(undefined);
      // A reload must not open the form again
      navigate(`/profiles/${id}/letter`, { replace: true, state: null });
    },
    onError: async (error) => {
      setProblem(tailoringProblemOf(error));
      await fetchAnew(client, query).catch(() => {});
    },
  });

  const { mutate: saveText, isPending: saving } = useMutation({
    mutationFn: ({ of, text }: { of: string; text: string }) => LettersService.lettersControllerChange(of, { text }),
    onSuccess: (saved) => {
      putQueryData<Letter>(client, letterKey(saved.id), saved);
      setDrafts((current) => {
        const draft = current[saved.id];
        return draft ? { ...current, [saved.id]: { ...draft, saved: saved.text } } : current;
      });
      notifications.show({ color: "green", message: tr("letter.saved") });
    },
    onError: () => notifications.show({ color: "red", message: tr("letter.saveFailed") }),
  });
  const save = () => {
    const text = letterId === undefined ? undefined : drafts[letterId]?.text;
    if (letterId !== undefined && text !== undefined) saveText({ of: letterId, text });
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
    putQueryData<Letters>(
      client,
      query.queryKey,
      (known) => known && { ...known, items: known.items.filter((item) => item.id !== removedId) },
    );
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
    if (failedAs) {
      return (
        <Alert color={failedAs === "notFound" ? "yellow" : "red"} title={tr(`profileEditor.${failedAs}`)}>
          {failedAs === "failed" && (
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
            text={drafts[letter.id]?.text ?? letter.text}
            onText={(text) => setDrafts((current) => ({ ...current, [letter.id]: { text, saved: letter.text } }))}
            saving={saving}
            onSave={() => save()}
            onAnother={() => open("form")}
            onDelete={() => onDelete(letter.id)}
          />
        )
      );
    }
    const failure = !problem && shown.failed ? jobProblemOf(shown.failed) : undefined;
    const written = letters.items.find(({ status }) => status === "DONE");
    const refusal = letters.refusal && limitProblemOf(letters.refusal);
    return (
      <VacancyForm
        texts="letter"
        value={asked}
        onChange={setAsked}
        status={letters}
        failure={failure && problemText(failure)}
        problem={problem && problemText(problem)}
        refusal={refusal && problemText(refusal)}
        raise={refusal?.key === "limit" && <MoreUses reason={problemText(refusal)} />}
        sending={sending}
        onSend={() => send({ vacancy: asked.vacancy.trim(), wishes: asked.wishes.trim() })}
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
            {profile.data ?? tr("profileEditor.back")}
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
      {!failedAs && !waiting && others.length > 0 && (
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
