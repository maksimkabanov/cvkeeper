import type { ReactNode } from "react";
import {
  ActionIcon,
  Button,
  Center,
  Group,
  Loader,
  ModalBody,
  ModalCloseButton,
  ModalContent,
  ModalHeader,
  ModalTitle,
} from "@mantine/core";
import { FileDown, Share2 } from "lucide-react";
import { ModalRoot } from "../../windows/windows";
import { useProfileT } from "../../profile-data/i18n";
import type { JsonResume } from "../../profile-data/model/types";
import type { PrintRequest } from "../api";
import { profilePdfName } from "../model/file-name";
import { LookPanes } from "./look-panes";
import { PdfAllowance, PreviewHint } from "./pdf-allowance";
import { ResumePreview } from "./resume-preview";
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
  return (
    <ModalRoot opened={opened} onClose={onClose} fullScreen>
      <ModalContent>
        {/* Inside the content, so each opening starts from the stored choice */}
        <PrintForm
          source={source}
          onShare={onShare}
          picker={picker}
          nothingToPrint={nothingToPrint}
        />
      </ModalContent>
    </ModalRoot>
  );
}

function PrintForm({
  source,
  onShare,
  picker,
  nothingToPrint,
}: {
  source: PrintSource | undefined;
  onShare: (() => void) | undefined;
  picker: ReactNode;
  nothingToPrint: ReactNode;
}) {
  const { tr } = useProfileT();
  const look = useTemplateChoice();
  const { chosen } = look;
  const { printing, allowance, download } = usePdfDownload();
  const request: PrintRequest | undefined =
    chosen && source ? { ...chosen.request, data: source.content } : undefined;

  const downloadPdf = () => {
    if (request && source) void download(profilePdfName(source), request);
  };

  return (
    // See `LookPanes` for what scrolls
    <div className="flex min-h-full flex-col lg:h-dvh">
      <ModalHeader className="shrink-0 gap-3 border-b border-border/60">
        <ModalTitle className="min-w-0 flex-1 truncate" fw={600}>
          {source ? tr("print.titleOf", { title: source.title }) : tr("print.title")}
        </ModalTitle>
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
          <ModalCloseButton aria-label={tr("print.close")} />
        </Group>
      </ModalHeader>

      {nothingToPrint ? (
        <ModalBody className="flex-1 pt-4 lg:min-h-0">{nothingToPrint}</ModalBody>
      ) : (
        <LookPanes look={look} content={source?.content} picker={picker}>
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
        </LookPanes>
      )}
    </div>
  );
}
