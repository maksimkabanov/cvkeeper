import { useCallback, useEffect, useState, type ReactNode } from "react";
import { Alert, Button, Center, Group, Loader, Modal, Paper, Stack, Text } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { FileDown } from "lucide-react";
import { downloadBlob } from "../../profile-data/api";
import { useProfileT } from "../../profile-data/i18n";
import { printResume, templateCatalog, type PrintRequest } from "../api";
import { profilePdfName } from "../model/file-name";
import { loadPrintChoice, savePrintChoice, type PrintChoice } from "../model/print-choice";
import { printProblemOf } from "../model/print-problem";
import {
  resolveSettings,
  resumeLanguageOf,
  settingsToSave,
  type CatalogTemplate,
} from "../model/settings";
import { ResumePreview } from "./resume-preview";
import { TemplatePicker } from "./template-picker";
import { TemplateSettings } from "./template-settings";

/** Profile data to print, saved or not; see `profilePdfName` for the name of the file. */
export type PrintSource = { title: string; content: object };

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
  return (
    <Modal.Root opened={opened} onClose={onClose} fullScreen>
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
  const [templates, setTemplates] = useState<CatalogTemplate[]>();
  const [failed, setFailed] = useState(false);
  const [choice, setChoice] = useState<PrintChoice>(loadPrintChoice);
  const [printing, setPrinting] = useState(false);

  const load = useCallback(() => {
    setFailed(false);
    templateCatalog().then(setTemplates, () => setFailed(true));
  }, []);

  useEffect(load, [load]);

  const choose = (next: PrintChoice) => {
    setChoice(next);
    savePrintChoice(next);
  };

  // A stored template may be gone from the catalog.
  const template = templates?.find((t) => t.id === choice.templateId) ?? templates?.[0];
  const shown = template && resolveSettings(template, choice.settings, resumeLanguageOf(locale));
  const request: PrintRequest | undefined =
    template && shown && source
      ? {
          templateId: template.id,
          settings: { ...settingsToSave(template, choice.settings), language: shown.language },
          data: source.content,
        }
      : undefined;

  const downloadPdf = async () => {
    if (!request || !source || printing) return;
    setPrinting(true);
    try {
      downloadBlob(profilePdfName(source), await printResume(request));
    } catch (error) {
      const { key, values } = printProblemOf(error);
      notifications.show({ color: "red", message: tr(key, values) });
    } finally {
      setPrinting(false);
    }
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
          <Button
            leftSection={<FileDown size={16} />}
            onClick={() => void downloadPdf()}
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
            <Button size="xs" variant="light" color="red" onClick={load}>
              {tr("templates.retry")}
            </Button>
          </Alert>
        ) : !templates || !template || !shown ? (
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
                  templates={templates}
                  value={template.id}
                  locale={locale}
                  onChange={(templateId) => choose({ ...choice, templateId })}
                />
              </Paper>
              <Paper withBorder radius="lg" p="md">
                <TemplateSettings
                  template={template}
                  shown={shown}
                  onChange={(key, value) =>
                    choose({ ...choice, settings: { ...choice.settings, [key]: value } })
                  }
                />
              </Paper>
            </Stack>
            <div className="lg:min-h-0 lg:overflow-y-auto lg:overscroll-contain">
              {request ? (
                <ResumePreview
                  templateId={request.templateId}
                  settings={request.settings ?? {}}
                  data={request.data}
                  title={tr("resumeEditor.previewTitle")}
                  failedText={tr("resumeEditor.previewFailed")}
                />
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
