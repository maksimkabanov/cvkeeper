import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import {
  Alert,
  Anchor,
  Button,
  FileInput,
  Group,
  Loader,
  Stack,
  Text,
  TextInput,
} from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { FileCheck, FileText, FileX } from "lucide-react";
import { useLocation, useNavigate } from "react-router";
import { keepPreviousData, queryOptions, useQuery, useQueryClient } from "@tanstack/react-query";
import { ResumeImportService } from "@repo/api-client";
import { fetchAnew, putQueryData } from "../../queries/query-changes";
import { asksForImport } from "../../waiting-results/model/results";
import { useWaitingResults } from "../../waiting-results/waiting-results-context";
import { isActive, useWaitNotice } from "../../waiting/use-wait-notice";
import { Modal } from "../../windows/windows";
import { useNameLimit } from "../../name-limit/name-limit-context";
import { sourceOfPdfProblem } from "../../plans/model/offer";
import { usePlanOffer } from "../../plans/offer-context";
import { nameLimitOf, profileLimitOf, statusOf } from "../api";
import { freeTitle, freeTitleQuery } from "../free-title";
import { useProfileT } from "../i18n";
import {
  jobProblemOf,
  limitProblemOf,
  pdfProblemOf,
  type PdfImportStatus,
  type PdfJob,
  type PdfProblem,
} from "../model/pdf-problem";
import { RESUME_FILES } from "../model/resume-files";
import { titleSchema } from "../model/schema";
import { importDocument, titleForImport } from "../model/transfer";
import type { JsonResume } from "../model/types";
import { useImportReport } from "./resume-import";

const POLL_MS = 2_000;

const importQuery = queryOptions({
  queryKey: ["profiles", "import"],
  queryFn: (): Promise<PdfImportStatus> => ResumeImportService.resumeImportControllerStatus(),
  // The notice about the wait counts the time from every answer, also from one that says the same
  structuralSharing: false,
});

/** What opens the dialog: its look tells how the last reading goes. */
export type PdfImportAction = {
  label: string;
  icon: ReactNode;
  /** The limits are being checked. */
  loading: boolean;
  /** A file is being read, or how that ended waits to be seen. */
  pending: boolean;
  /** A draft waits to be saved. */
  ready: boolean;
  open: () => void;
};

/**
 * Makes a profile from a PDF or Word file: a dialog and the action that opens it, left out
 * while the api cannot read files. The api reads the file in the background:
 * the user may leave, and the action then tells how the reading goes.
 */
export function usePdfImport({
  newTitle,
  newFor,
  employeeField,
  onCreate,
}: {
  /** The title until one is typed or known from a file; numbered when a profile of `newFor` has it. */
  newTitle: string;
  /** The employee it is for, null for nobody. */
  newFor: string | null;
  /** Where a company chooses whose resume it is. */
  employeeField?: ReactNode;
  /** Stores the profile and opens it; rejects when it was not stored. */
  onCreate: (title: string, content: JsonResume) => Promise<void>;
}): {
  dialog: ReactNode;
  action?: PdfImportAction;
  /** Whether it is known if files can be read: until then nothing beside the action may take its place. */
  settled: boolean;
} {
  const { tr, locale } = useProfileT();
  const showReport = useImportReport();
  const { reload: reloadWaiting } = useWaitingResults();
  const { offerPlans } = usePlanOffer();
  const { tellNameLimit } = useNameLimit();
  const client = useQueryClient();
  // Without an answer the button stays as it was
  const { data: status, isFetched: settled } = useQuery({
    ...importQuery,
    refetchInterval: ({ state }) => (isActive(state.data?.job) ? POLL_MS : false),
    refetchOnWindowFocus: ({ state }) => (isActive(state.data?.job) ? "always" : false),
  });
  const [opened, setOpened] = useState(false);
  const [checking, setChecking] = useState(false);
  const [busy, setBusy] = useState(false);
  /** What the user has typed; until then a title is suggested. */
  const [typedTitle, setTypedTitle] = useState<string>();
  const [file, setFile] = useState<File | null>(null);
  const [problem, setProblem] = useState<PdfProblem>();
  /** The file chosen in this dialog: stored without asking once it is read. */
  const [awaited, setAwaited] = useState<string>();

  const dateText = (date: Date) =>
    new Intl.DateTimeFormat(locale, { dateStyle: "long", timeStyle: "short" }).format(date);

  const job = status?.job;
  const notice = useWaitNotice(job);
  const active = isActive(job);
  const { data: free } = useQuery({
    ...freeTitleQuery(newTitle, newFor),
    enabled: opened,
    placeholderData: keepPreviousData,
  });
  const title =
    typedTitle ??
    (job?.status === "DONE"
      ? titleForImport(job.fileName, tr("profiles.defaultTitle"))
      : (free ?? newTitle));

  const loadStatus = useCallback(() => fetchAnew(client, importQuery).catch(() => undefined), [client]);

  // The menu and its notice lead to a reading, also from this page: it opens at once, and not again after a reload
  const led = asksForImport(useLocation().state);
  const navigate = useNavigate();
  useEffect(() => {
    if (!led) return;
    navigate(".", { replace: true, state: null });
    void loadStatus().then((loaded) => loaded?.job && setOpened(true));
  }, [led, loadStatus, navigate]);

  const dismiss = async ({ id }: PdfJob) => {
    try {
      await ResumeImportService.resumeImportControllerDismiss(id);
    } catch {
      // Still there: it is offered again and expires by itself
    }
    // The menu too: the new profile may be open already
    await Promise.all([loadStatus(), reloadWaiting()]);
  };

  /** After a file is read: how many more may be. */
  const tellRemaining = () => {
    if (!status) return;
    const { remaining, limit, availableAt } = status;
    notifications.show({
      color: remaining === 0 ? "yellow" : "green",
      autoClose: 10_000,
      message: availableAt
        ? tr("profiles.pdf.doneLast", { date: dateText(new Date(availableAt)) })
        : tr("profiles.pdf.done", { remaining, limit }),
    });
  };

  const store = async (ready: PdfJob) => {
    setBusy(true);
    setProblem(undefined);
    try {
      const { content } = await ResumeImportService.resumeImportControllerResult(ready.id);
      const document = importDocument(content);
      await onCreate(title.trim(), document.content);
      showReport(document);
      tellRemaining();
      await dismiss(ready);
    } catch (error) {
      const limit = profileLimitOf(error);
      const names = nameLimitOf(error);
      // Gone when another tab has stored it: the new status shows that
      if (names !== undefined) {
        // The text of the file stays, to be saved from an account of a company
        tellNameLimit(names, "save");
        setProblem({ key: "names", limit: names });
      } else if (statusOf(error) !== 404) {
        report(limit === undefined ? { key: "failed" } : { key: "profiles", limit });
      }
      await loadStatus();
    } finally {
      setBusy(false);
    }
  };

  // Only under the open dialog: otherwise the user is busy with something else
  const storeAtOnce = opened && job?.status === "DONE" && job.id === awaited;
  const onAwaitedRead = useRef(() => {});
  useEffect(() => {
    onAwaitedRead.current = () => {
      setAwaited(undefined);
      if (job) void store(job);
    };
  });
  useEffect(() => {
    if (storeAtOnce) onAwaitedRead.current();
  }, [storeAtOnce]);

  if (!status || (!status.enabled && !job)) return { dialog: null, settled };

  const problemText = ({ key, availableAt, limit }: PdfProblem) =>
    key === "profiles"
      ? tr("profiles.limitReached", { limit: limit ?? "" })
      : key === "names"
        ? tr("nameLimit.save", { limit: limit ?? "" })
        : tr(`profiles.pdf.problems.${key}`, {
          date: availableAt ? dateText(availableAt) : "",
          size: Math.floor(status.maxFileBytes / 1024 / 1024),
        });

  /** Shows the paid plans, when one of them raises the limit that was reached. */
  const offerFor = (refused: PdfProblem): boolean => {
    const source = sourceOfPdfProblem(refused.key);
    if (source) offerPlans(source, problemText(refused));
    return source !== undefined;
  };

  /** Tells in the dialog why it failed, with the plans over it for a limit. */
  const report = (failure: PdfProblem) => {
    setProblem(failure);
    offerFor(failure);
  };

  const onFile = (chosen: File | null) => {
    const tooLarge = chosen !== null && chosen.size > status.maxFileBytes;
    setFile(tooLarge ? null : chosen);
    setProblem(tooLarge ? { key: "tooLarge" } : undefined);
  };

  const send = async () => {
    if (!file) return;
    setBusy(true);
    setProblem(undefined);
    try {
      const queued = await ResumeImportService.resumeImportControllerAdd({ file });
      setTypedTitle(title);
      setFile(null);
      putQueryData<PdfImportStatus>(client, importQuery.queryKey, queued);
      setAwaited(queued.job?.id);
    } catch (error) {
      if (statusOf(error) === 409) {
        // The status shows the file that another tab has sent: the title was not for it
        setTypedTitle(undefined);
        setFile(null);
      } else {
        report(pdfProblemOf(error));
      }
      await loadStatus();
    } finally {
      setBusy(false);
    }
  };

  /** Opens the dialog only when a file may be sent or a reading is there to see. */
  const open = async () => {
    setChecking(true);
    // The title too, or it would change in the open dialog
    const [now] = await Promise.all([loadStatus(), freeTitle(client, newTitle, newFor)]);
    setChecking(false);
    if (!now) {
      notifications.show({ color: "red", message: tr("profiles.errorGeneric") });
      return;
    }
    if (!now.job) {
      if (!now.enabled || now.refusal) {
        const refused = now.refusal ? limitProblemOf(now.refusal) : { key: "failed" as const };
        if (offerFor(refused)) return;
        notifications.show({
          color: "yellow",
          // Long enough to read when to come back
          autoClose: 10_000,
          message: problemText(refused),
        });
        return;
      }
      setTypedTitle(undefined);
    }
    setFile(null);
    setProblem(undefined);
    setOpened(true);
  };

  const close = () => {
    setOpened(false);
    setAwaited(undefined);
    // The user has seen why
    if (job?.status === "FAILED") void dismiss(job);
  };

  const look = active
    ? { label: tr("profiles.pdf.stateReading"), icon: <Loader size={16} /> }
    : job?.status === "DONE"
      ? { label: tr("profiles.pdf.stateReady"), icon: <FileCheck size={16} /> }
      : job?.status === "FAILED"
        ? { label: tr("profiles.pdf.stateFailed"), icon: <FileX size={16} /> }
        : { label: tr("profiles.pdf.import"), icon: <FileText size={16} /> };

  // The failure of the last file says nothing about the one chosen after it
  const shownProblem = problem ?? (job?.status === "FAILED" && !file ? jobProblemOf(job) : undefined);
  const refusal = status.refusal && limitProblemOf(status.refusal);

  const { limit, days, remaining, renewsAt } = status;
  const remainingText = [
    tr("profiles.pdf.remaining", { remaining, limit }),
    tr("profiles.pdf.advice"),
    renewsAt
      ? tr("profiles.pdf.renewsAt", { date: dateText(new Date(renewsAt)) })
      : tr("profiles.pdf.renews", { days }),
  ].join(" ");

  const titleField = (
    <>
      <TextInput
        data-autofocus
        label={tr("profiles.titleLabel")}
        value={title}
        onChange={(event) => setTypedTitle(event.currentTarget.value)}
        maxLength={titleSchema.maxLength}
      />
      {employeeField}
    </>
  );

  const dialog = (
    <Modal
      opened={opened}
      onClose={() => !busy && close()}
      withCloseButton={!busy}
      title={tr("profiles.pdf.title")}
    >
      {busy || active ? (
        <Stack align="center" gap="sm" py="lg" role="status">
          <Loader />
          <Text size="sm" ta="center">
            {tr(notice === undefined ? "profiles.pdf.reading" : "profiles.pdf.waiting")}
          </Text>
          {notice !== undefined && (
            <Text size="sm" ta="center">
              {notice === 0
                ? tr("resumeEditor.pdfUnderMinute")
                : tr("resumeEditor.pdfMinutes", { minutes: notice })}
            </Text>
          )}
          {active && (
            <Text size="sm" c="dimmed" ta="center">
              {tr("profiles.pdf.canLeave")}
            </Text>
          )}
        </Stack>
      ) : job?.status === "DONE" ? (
        <form
          key="save"
          onSubmit={(event) => {
            event.preventDefault();
            if (title.trim()) void store(job);
          }}
        >
          <Stack gap="md">
            {problem && (
              <Alert color="yellow">
                {problem.key === "profiles" || problem.key === "names" ? problemText(problem) : tr("profiles.pdf.notStored")}
              </Alert>
            )}
            <Text size="sm" className="break-words">
              {tr("profiles.pdf.ready", { file: job.fileName })}
            </Text>
            {titleField}
            <Group justify="flex-end">
              <Button variant="default" onClick={() => void dismiss(job)}>
                {tr("profiles.pdf.discard")}
              </Button>
              <Button type="submit" disabled={!title.trim()}>
                {tr("profiles.pdf.save")}
              </Button>
            </Group>
          </Stack>
        </form>
      ) : (
        <form
          key="send"
          onSubmit={(event) => {
            event.preventDefault();
            if (title.trim()) void send();
          }}
        >
          <Stack gap="md">
            <Text size="sm">{tr("profiles.pdf.text")}</Text>
            {titleField}
            <FileInput
              label={tr("profiles.pdf.file")}
              placeholder={tr("profiles.pdf.choose")}
              leftSection={<FileText size={16} />}
              accept={RESUME_FILES}
              clearable
              value={file}
              onChange={onFile}
            />
            {!refusal &&
              (status.remaining === 1 ? (
                <Alert color="yellow">{remainingText}</Alert>
              ) : (
                <Text size="sm" fw={500}>
                  {remainingText}
                </Text>
              ))}
            <Text size="sm" c="dimmed">
              {tr("profiles.pdf.privacy")}{" "}
              <Anchor href={`/${locale}/privacy`} target="_blank" size="sm" underline="always">
                {tr("profiles.pdf.privacyLink")}
              </Anchor>
            </Text>
            {shownProblem && <Alert color="yellow">{problemText(shownProblem)}</Alert>}
            {refusal && refusal.key !== shownProblem?.key && (
              <Alert color="yellow">{problemText(refusal)}</Alert>
            )}
            <Group justify="flex-end">
              <Button
                type="submit"
                disabled={!file || !title.trim() || !!refusal || !status.enabled}
              >
                {tr("profiles.pdf.start")}
              </Button>
            </Group>
          </Stack>
        </form>
      )}
    </Modal>
  );

  return {
    dialog,
    settled,
    action: {
      ...look,
      loading: checking,
      pending: job !== undefined,
      ready: job?.status === "DONE",
      open: () => void open(),
    },
  };
}
