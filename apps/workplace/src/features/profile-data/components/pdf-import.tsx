import { useCallback, useEffect, useRef, useState } from "react";
import { Alert, Anchor, Button, FileButton, Group, Loader, Modal, Stack, Text } from "@mantine/core";
import { FileText, FileUp } from "lucide-react";
import { ResumeImportService } from "@repo/api-client";
import { useUnsavedChanges } from "../../unsaved/use-unsaved-changes";
import { profileLimitOf } from "../api";
import { useProfileT } from "../i18n";
import { pdfProblemOf, type PdfProblem } from "../model/pdf-problem";
import { importDocument, titleForImport, type ImportedDocument } from "../model/transfer";
import type { JsonResume } from "../model/types";
import { useImportReport } from "./resume-import";

type Status = Awaited<ReturnType<typeof ResumeImportService.resumeImportControllerStatus>>;

/** A resume that was read but is not stored yet. */
type Draft = { title: string; document: ImportedDocument };

/**
 * A button that makes a profile from a PDF, with its dialog. Shown only while
 * the api can read files. A read resume is stored at once, without asking for
 * a name: a closed dialog would waste the one file a week.
 */
export function PdfImport({
  onCreate,
}: {
  /** Stores the profile and opens it; rejects when it was not stored. */
  onCreate: (title: string, content: JsonResume) => Promise<void>;
}) {
  const { tr, locale } = useProfileT();
  const showReport = useImportReport();
  const [status, setStatus] = useState<Status>();
  const [opened, setOpened] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<PdfProblem>();
  /** Kept when storing fails, to try again without reading the file again. */
  const [draft, setDraft] = useState<Draft>();
  const resetFile = useRef<() => void>(null);

  const loadStatus = useCallback(async () => {
    try {
      setStatus(await ResumeImportService.resumeImportControllerStatus());
    } catch {
      // Without an answer the button stays as it was
    }
  }, []);

  useEffect(() => void loadStatus(), [loadStatus]);

  // A read resume that is not stored is lost with the page
  useUnsavedChanges(draft !== undefined && !busy);
  // Not `useUnsavedChanges`: it would hold back opening the new profile
  useEffect(() => {
    if (!busy) return;
    const onBeforeUnload = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [busy]);

  if (!status?.enabled) return null;

  const dateText = (date: Date) =>
    new Intl.DateTimeFormat(locale, { dateStyle: "long", timeStyle: "short" }).format(date);

  const problemText = ({ key, availableAt, limit }: PdfProblem) =>
    key === "profiles"
      ? tr("profiles.limitReached", { limit: limit ?? "" })
      : tr(`profiles.pdf.problems.${key}`, {
          date: availableAt ? dateText(availableAt) : "",
          size: Math.floor(status.maxFileBytes / 1024 / 1024),
        });

  const store = async (read: Draft) => {
    setBusy(true);
    setProblem(undefined);
    try {
      await onCreate(read.title, read.document.content);
      setDraft(undefined);
      showReport(read.document);
    } catch (error) {
      setDraft(read);
      const limit = profileLimitOf(error);
      if (limit !== undefined) setProblem({ key: "profiles", limit });
    } finally {
      setBusy(false);
    }
  };

  const onFile = async (file: File | null) => {
    if (!file) return;
    // Or the same file, once corrected, could not be chosen again
    resetFile.current?.();
    if (file.size > status.maxFileBytes) return setProblem({ key: "tooLarge" });
    setBusy(true);
    setProblem(undefined);
    try {
      const { content } = await ResumeImportService.resumeImportControllerRead({ file });
      await store({
        title: titleForImport(file.name, tr("profiles.defaultTitle")),
        document: importDocument(content),
      });
    } catch (error) {
      setProblem(pdfProblemOf(error));
    } finally {
      setBusy(false);
      void loadStatus();
    }
  };

  const open = () => {
    setProblem(undefined);
    setOpened(true);
    void loadStatus();
  };

  return (
    <>
      <Button variant="default" leftSection={<FileText size={16} />} onClick={open}>
        {tr("profiles.pdf.import")}
      </Button>
      <Modal
        opened={opened}
        onClose={() => !busy && setOpened(false)}
        withCloseButton={!busy}
        title={tr("profiles.pdf.title")}
      >
        {busy ? (
          <Stack align="center" gap="sm" py="lg" role="status">
            <Loader />
            <Text size="sm" ta="center">
              {tr("profiles.pdf.reading")}
            </Text>
          </Stack>
        ) : draft ? (
          <Stack gap="md">
            <Alert color="yellow">
              {problem ? problemText(problem) : tr("profiles.pdf.notStored")}
            </Alert>
            <Text size="sm">{tr("profiles.pdf.draftKept")}</Text>
            <Group justify="flex-end">
              <Button onClick={() => void store(draft)}>{tr("profiles.retry")}</Button>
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
            {problem && <Alert color="yellow">{problemText(problem)}</Alert>}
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
                    disabled={status.remaining === 0}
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
