import { useRef, useState, type ReactNode } from "react";
import { ActionIcon, Alert, Button, Center, Group, Loader, Modal, Paper, Stack, Text } from "@mantine/core";
import { FileDown, Share2 } from "lucide-react";
import { useSaveFile } from "../../downloads/save-file-context";
import { usePlanOffer } from "../../plans/offer-context";
import { useProfileT } from "../../profile-data/i18n";
import type { JsonResume } from "../../profile-data/model/types";
import { useResumeLinks } from "../../resume-links/links-context";
import type { PrintRequest } from "../api";
import { profilePdfName } from "../model/file-name";
import { LookButton, LookDrawer } from "./look-drawer";
import { PdfAllowance, PreviewHint } from "./pdf-allowance";
import { ResumePreview } from "./resume-preview";
import { FoldedTemplatePicker } from "./template-picker";
import { TemplateSettings } from "./template-settings";
import { usePdfDownload } from "./use-pdf-download";
import { useTemplateChoice } from "./use-template-choice";

/** Profile data to print, saved or not; see `profilePdfName` for the name of the file. */
export type PrintSource = { title: string; content: JsonResume };

/**
 * Prints profile data without creating a resume: a template, its settings and
 * the pages as the renderer lays them out, over the whole screen. On narrow
 * screens the pages come first and the look is behind a button. Open while
 * `opened`; without a `source` yet it shows that the data is loading.
 * `onShare` leads from the chosen look to a link to the resume.
 * `picker` chooses what to print, above the template; `nothingToPrint` takes
 * the place of the form when there is no data at all.
 */
export function PrintDialog({
  opened,
  source,
  onClose,
  onShare,
  picker,
  nothingToPrint,
}: {
  opened: boolean;
  source: PrintSource | undefined;
  onClose: () => void;
  onShare?: () => void;
  picker?: ReactNode;
  nothingToPrint?: ReactNode;
}) {
  const { offering } = usePlanOffer();
  const { handing } = useSaveFile();
  const { sharing } = useResumeLinks();
  const [choosing, setChoosing] = useState(false);
  const close = () => {
    setChoosing(false);
    onClose();
  };
  return (
    <Modal.Root
      opened={opened}
      onClose={close}
      closeOnEscape={!offering && !handing && !sharing && !choosing}
      fullScreen
    >
      <Modal.Content>
        {/* Inside the content, so each opening starts from the stored choice */}
        <PrintForm
          source={source}
          onShare={onShare}
          picker={picker}
          nothingToPrint={nothingToPrint}
          choosing={choosing}
          onChoosing={setChoosing}
        />
      </Modal.Content>
    </Modal.Root>
  );
}

function PrintForm({
  source,
  onShare,
  picker,
  nothingToPrint,
  choosing,
  onChoosing,
}: {
  source: PrintSource | undefined;
  onShare: (() => void) | undefined;
  picker: ReactNode;
  nothingToPrint: ReactNode;
  /** The look is open over the pages, on a narrow screen. */
  choosing: boolean;
  onChoosing: (choosing: boolean) => void;
}) {
  const { tr, locale } = useProfileT();
  const { failed, retry, chosen, chooseTemplate, chooseSetting } = useTemplateChoice();
  const pages = useRef<HTMLDivElement>(null);
  const { printing, allowance, download } = usePdfDownload();
  const request: PrintRequest | undefined =
    chosen && source ? { ...chosen.request, data: source.content } : undefined;

  const downloadPdf = () => {
    if (request && source) void download(profilePdfName(source), request);
  };

  const templatePicker = chosen && (
    <FoldedTemplatePicker
      templates={chosen.templates}
      value={chosen.template.id}
      locale={locale}
      onChange={chooseTemplate}
    />
  );
  const templateSettings = chosen && (
    <TemplateSettings
      template={chosen.template}
      shown={chosen.shown}
      content={source?.content}
      onChange={chooseSetting}
    />
  );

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
          {onShare && (
            <>
              <Button
                variant="default"
                leftSection={<Share2 size={16} />}
                onClick={onShare}
                disabled={!request}
                visibleFrom="sm"
              >
                {tr("share.action")}
              </Button>
              <ActionIcon
                variant="default"
                size={36}
                onClick={onShare}
                disabled={!request}
                aria-label={tr("share.action")}
                hiddenFrom="sm"
              >
                <Share2 size={16} />
              </ActionIcon>
            </>
          )}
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
              <Paper withBorder radius="lg" p="md" className="max-lg:hidden">
                <Text fw={600} size="sm" mb="xs">
                  {tr("resumeEditor.templateLabel")}
                </Text>
                {templatePicker}
              </Paper>
              <Paper withBorder radius="lg" p="md" className="max-lg:hidden">
                {templateSettings}
              </Paper>
            </Stack>
            <div
              ref={pages}
              // Scrolled with the arrow keys once in focus
              role="region"
              aria-label={tr("resumeEditor.previewTitle")}
              tabIndex={0}
              className="scroll-mt-20 lg:min-h-0 lg:overflow-y-auto lg:overscroll-contain"
            >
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
      {chosen && !nothingToPrint && (
        <>
          {/* With the look open, the end of the pages can still be scrolled out from under it */}
          {choosing && <div className="h-[55dvh] shrink-0 lg:hidden" />}
          <div className="sticky bottom-0 z-10 px-4 pb-4 lg:hidden">
            <LookButton
              template={chosen.template}
              shown={chosen.shown}
              locale={locale}
              onClick={() => {
                onChoosing(true);
                // Into the half the settings leave free; whoever has scrolled further keeps the place
                if ((pages.current?.getBoundingClientRect().top ?? 0) > 0) pages.current?.scrollIntoView();
              }}
            />
          </div>
          <LookDrawer opened={choosing} onClose={() => onChoosing(false)}>
            <Stack gap="lg">
              {templatePicker}
              {templateSettings}
            </Stack>
          </LookDrawer>
        </>
      )}
    </div>
  );
}
