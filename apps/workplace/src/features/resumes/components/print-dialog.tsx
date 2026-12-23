import type { ReactNode } from "react";
import { Alert, Button, Center, Group, Loader, Modal, Paper, Stack, Text } from "@mantine/core";
import { FileDown } from "lucide-react";
import { useSaveFile } from "../../downloads/save-file-context";
import { usePlanOffer } from "../../plans/offer-context";
import { useProfileT } from "../../profile-data/i18n";
import type { JsonResume } from "../../profile-data/model/types";
import type { PrintRequest } from "../api";
import { profilePdfName } from "../model/file-name";
import { PdfAllowance, PreviewHint } from "./pdf-allowance";
import { ResumePreview } from "./resume-preview";
import { TemplatePicker } from "./template-picker";
import { TemplateSettings } from "./template-settings";
import { usePdfDownload } from "./use-pdf-download";
import { useTemplateChoice } from "./use-template-choice";

/** Profile data to print, saved or not; see `profilePdfName` for the name of the file. */
export type PrintSource = { title: string; content: JsonResume };

/**
 * Prints profile data without creating a resume: a template, its settings and
 * the pages as the renderer lays them out, over the whole screen. Open while
 * `opened`; without a `source` yet it shows that the data is loading.
 * `picker` chooses what to print, above the template; `nothingToPrint` takes
 * the place of the form when there is no data at all.
 */
export function PrintDialog({
  opened,
  source,
  onClose,
  picker,
  nothingToPrint,
}: {
  opened: boolean;
  source: PrintSource | undefined;
  onClose: () => void;
  picker?: ReactNode;
  nothingToPrint?: ReactNode;
}) {
  const { offering } = usePlanOffer();
  const { handing } = useSaveFile();
  return (
    <Modal.Root opened={opened} onClose={onClose} closeOnEscape={!offering && !handing} fullScreen>
      <Modal.Content>
        {/* Inside the content, so each opening starts from the stored choice */}
        <PrintForm source={source} picker={picker} nothingToPrint={nothingToPrint} />
      </Modal.Content>
    </Modal.Root>
  );
}

function PrintForm({
  source,
  picker,
  nothingToPrint,
}: {
  source: PrintSource | undefined;
  picker: ReactNode;
  nothingToPrint: ReactNode;
}) {
  const { tr, locale } = useProfileT();
  const { failed, retry, chosen, chooseTemplate, chooseSetting } = useTemplateChoice();
  const { printing, allowance, download } = usePdfDownload();
  const request: PrintRequest | undefined =
    chosen && source ? { ...chosen.request, data: source.content } : undefined;

  const downloadPdf = () => {
    if (request && source) void download(profilePdfName(source), request);
  };

  return (
    // On wide screens the settings and the preview scroll on their own, as in
    // the resume editor; on narrow ones the whole dialog scrolls.
    <div className="flex min-h-full flex-col lg:h-dvh">
      <Modal.Header className="shrink-0 gap-3 border-b border-border/60">
        <Modal.Title className="min-w-0 flex-1 truncate" fw={600}>
          {source ? tr("print.titleOf", { title: source.title }) : tr("print.title")}
        </Modal.Title>
        <Group gap="xs" wrap="nowrap" className="shrink-0">
          <PdfAllowance allowance={allowance} />
          <Button
            leftSection={<FileDown size={16} />}
            onClick={downloadPdf}
            disabled={!request}
            loading={printing}
          >
            {tr("resumeEditor.downloadPdf")}
          </Button>
          <Modal.CloseButton aria-label={tr("print.close")} />
        </Group>
      </Modal.Header>

      <Modal.Body className="flex-1 pt-4 lg:min-h-0">
        {nothingToPrint ? (
          nothingToPrint
        ) : failed ? (
          <Alert color="red" title={tr("templates.loadFailed")} maw={600}>
            <Button size="xs" variant="light" color="red" onClick={retry}>
              {tr("templates.retry")}
            </Button>
          </Alert>
        ) : !chosen ? (
          <Center py="xl">
            <Loader />
          </Center>
        ) : (
          <div className="grid items-start gap-6 lg:h-full lg:grid-cols-[360px_minmax(0,1fr)] lg:grid-rows-[minmax(0,1fr)] lg:items-stretch">
            <Stack gap="md" className="lg:min-h-0 lg:overflow-y-auto lg:overscroll-contain">
              {picker}
              <Paper withBorder radius="lg" p="md">
                <Text fw={600} size="sm" mb="xs">
                  {tr("resumeEditor.templateLabel")}
                </Text>
                <TemplatePicker
                  templates={chosen.templates}
                  value={chosen.template.id}
                  locale={locale}
                  onChange={chooseTemplate}
                />
              </Paper>
              <Paper withBorder radius="lg" p="md">
                <TemplateSettings
                  template={chosen.template}
                  shown={chosen.shown}
                  content={source?.content}
                  onChange={chooseSetting}
                />
              </Paper>
            </Stack>
            <div className="lg:min-h-0 lg:overflow-y-auto lg:overscroll-contain">
              {request ? (
                <>
                  <PreviewHint allowance={allowance} />
                  <ResumePreview
                    templateId={request.templateId}
                    settings={request.settings ?? {}}
                    data={request.data}
                    title={tr("resumeEditor.previewTitle")}
                    failedText={tr("resumeEditor.previewFailed")}
                  />
                </>
              ) : (
                <Center py="xl">
                  <Loader />
                </Center>
              )}
            </div>
          </div>
        )}
      </Modal.Body>
    </div>
  );
}
