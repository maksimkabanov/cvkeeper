import { useCallback, useEffect, useRef, useState } from "react";
import { Alert, Anchor, Button, FileButton, Group, Loader, Modal, Stack, Text } from "@mantine/core";
import { FileCheck, FileText, FileUp, FileX } from "lucide-react";
import { ResumeImportService } from "@repo/api-client";
import { profileLimitOf, statusOf } from "../api";
import { useProfileT } from "../i18n";
import {
  isActive,
  jobProblemOf,
  pdfProblemOf,
  type PdfImportStatus,
  type PdfJob,
  type PdfProblem,
} from "../model/pdf-problem";
import { importDocument, titleForImport } from "../model/transfer";
import type { JsonResume } from "../model/types";
import { useImportReport } from "./resume-import";

const POLL_MS = 2_000;

/**
 * A button that makes a profile from a PDF, with its dialog. Shown only while
 * the api can read files. The api reads the file in the background: the user
 * may leave, and the button then tells how the reading goes.
 */
export function PdfImport({
  onCreate,
}: {
  /** Stores the profile and opens it; rejects when it was not stored. */
  onCreate: (title: string, content: JsonResume) => Promise<void>;
}) {
  const { tr, locale } = useProfileT();
  const showReport = useImportReport();
  const [status, setStatus] = useState<PdfImportStatus>();
  const [opened, setOpened] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<PdfProblem>();
  /** The file chosen in this dialog: stored without asking once it is read. */
  const [awaited, setAwaited] = useState<string>();
  const resetFile = useRef<() => void>(null);

  const job = status?.job;
  const active = isActive(job);

  const loadStatus = useCallback(async () => {
    try {
      setStatus(await ResumeImportService.resumeImportControllerStatus());
    } catch {
      // Without an answer the button stays as it was
    }
  }, []);

  useEffect(() => void loadStatus(), [loadStatus]);

  useEffect(() => {
    if (!active) return;
    const timer = setInterval(() => void loadStatus(), POLL_MS);
    return () => clearInterval(timer);
  }, [active, loadStatus]);

  const dismiss = async ({ id }: PdfJob) => {
    try {
      await ResumeImportService.resumeImportControllerDismiss(id);
    } catch {
      // Still there: it is offered again and expires by itself
    }
    await loadStatus();
  };

  const store = async (ready: PdfJob) => {
    setBusy(true);
    setProblem(undefined);
    try {
      const { fileName, content } = await ResumeImportService.resumeImportControllerResult(ready.id);
      const document = importDocument(content);
      await onCreate(titleForImport(fileName, tr("profiles.defaultTitle")), document.content);
      showReport(document);
      await dismiss(ready);
    } catch (error) {
      const limit = profileLimitOf(error);
      // Gone when another tab has stored it: the new status shows that
      if (statusOf(error) !== 404) {
        setProblem(limit === undefined ? { key: "failed" } : { key: "profiles", limit });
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

  if (!status || (!status.enabled && !job)) return null;

  const dateText = (date: Date) =>
    new Intl.DateTimeFormat(locale, { dateStyle: "long", timeStyle: "short" }).format(date);

  const problemText = ({ key, availableAt, limit }: PdfProblem) =>
    key === "profiles"
      ? tr("profiles.limitReached", { limit: limit ?? "" })
      : tr(`profiles.pdf.problems.${key}`, {
          date: availableAt ? dateText(availableAt) : "",
          size: Math.floor(status.maxFileBytes / 1024 / 1024),
        });

  const onFile = async (file: File | null) => {
    if (!file) return;
    // Or the same file, once corrected, could not be chosen again
    resetFile.current?.();
    if (file.size > status.maxFileBytes) return setProblem({ key: "tooLarge" });
    setBusy(true);
    setProblem(undefined);
    try {
      const queued = await ResumeImportService.resumeImportControllerAdd({ file });
      setStatus(queued);
      setAwaited(queued.job?.id);
    } catch (error) {
      // On a 409 the status shows the file that another tab has sent
      if (statusOf(error) !== 409) setProblem(pdfProblemOf(error));
      await loadStatus();
    } finally {
      setBusy(false);
    }
  };

  const open = () => {
    setProblem(undefined);
    setOpened(true);
    void loadStatus();
  };

  const close = () => {
    setOpened(false);
    setAwaited(undefined);
    // The user has seen why
    if (job?.status === "FAILED") void dismiss(job);
  };

  const buttonProps = active
    ? { leftSection: <Loader size={16} />, children: tr("profiles.pdf.stateReading") }
    : job?.status === "DONE"
      ? { leftSection: <FileCheck size={16} />, children: tr("profiles.pdf.stateReady") }
      : job?.status === "FAILED"
        ? { leftSection: <FileX size={16} />, children: tr("profiles.pdf.stateFailed") }
        : { leftSection: <FileText size={16} />, children: tr("profiles.pdf.import") };

  const shownProblem = problem ?? (job?.status === "FAILED" ? jobProblemOf(job) : undefined);

  return (
    <>
      <Button
        variant={job?.status === "DONE" ? "light" : "default"}
        color={job?.status === "DONE" ? "green" : undefined}
        onClick={open}
        {...buttonProps}
      />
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
              {job?.status === "QUEUED" && job.position !== undefined
                ? tr("profiles.pdf.queued", { position: job.position })
                : tr("profiles.pdf.reading")}
            </Text>
            {active && (
              <Text size="sm" c="dimmed" ta="center">
                {tr("profiles.pdf.canLeave")}
              </Text>
            )}
          </Stack>
        ) : job?.status === "DONE" ? (
          <Stack gap="md">
            {problem && (
              <Alert color="yellow">
                {problem.key === "profiles" ? problemText(problem) : tr("profiles.pdf.notStored")}
              </Alert>
            )}
            <Text size="sm" className="break-words">
              {tr("profiles.pdf.ready", { file: job.fileName })}
            </Text>
            <Group justify="flex-end">
              <Button variant="default" onClick={() => void dismiss(job)}>
                {tr("profiles.pdf.discard")}
              </Button>
              <Button onClick={() => void store(job)}>{tr("profiles.pdf.save")}</Button>
            </Group>
          </Stack>
        ) : (
          <Stack gap="md">
            <Text size="sm">{tr("profiles.pdf.text")}</Text>
            <Text size="sm" c="dimmed">
              {tr("profiles.pdf.privacy")}{" "}
              <Anchor href={`/${locale}/privacy`} target="_blank" size="sm" underline="always">
                {tr("profiles.pdf.privacyLink")}
              </Anchor>
            </Text>
            {shownProblem && <Alert color="yellow">{problemText(shownProblem)}</Alert>}
            <Text size="sm" fw={500}>
              {status.availableAt
                ? tr("profiles.pdf.nextAt", { date: dateText(new Date(status.availableAt)) })
                : tr("profiles.pdf.remaining", {
                    remaining: status.remaining,
                    days: status.days,
                  })}
            </Text>
            <Group justify="flex-end">
              <FileButton
                resetRef={resetFile}
                onChange={(file) => void onFile(file)}
                accept="application/pdf,.pdf"
              >
                {(props) => (
                  <Button
                    {...props}
                    leftSection={<FileUp size={16} />}
                    disabled={status.remaining === 0 || !status.enabled}
                  >
                    {tr("profiles.pdf.choose")}
                  </Button>
                )}
              </FileButton>
            </Group>
          </Stack>
        )}
      </Modal>
    </>
  );
}
