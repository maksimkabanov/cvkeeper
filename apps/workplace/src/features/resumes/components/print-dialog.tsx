import { useState, type ReactNode } from "react";
import {
  ActionIcon,
  Alert,
  Button,
  Center,
  Group,
  Loader,
  ModalBody,
  ModalCloseButton,
  ModalContent,
  ModalHeader,
  ModalTitle,
  Stack,
} from "@mantine/core";
import { FileDown, Share2 } from "lucide-react";
import { AnonymousFields } from "../../company/anonymous-fields";
import { CheckNames, ClientNames } from "../../company/client-names";
import { useAnonymousResume, type Anonymous } from "../../company/use-anonymous-resume";
import { useCompany } from "../../company/use-company";
import { ModalRoot } from "../../windows/windows";
import { useProfileT } from "../../profile-data/i18n";
import type { JsonResume } from "../../profile-data/model/types";
import type { PrintRequest } from "../api";
import { anonymousPdfName, profilePdfName } from "../model/file-name";
import { LookPanes } from "./look-panes";
import { PdfAllowance, PreviewHint } from "./pdf-allowance";
import { ResumePreview } from "./resume-preview";
import { usePdfDownload } from "./use-pdf-download";
import { useTemplateChoice, type useLook } from "./use-template-choice";

/** Profile data to print, saved or not; see `profilePdfName` for the name of the file. */
export type PrintSource = { title: string; content: JsonResume };

/**
 * Prints profile data without creating a resume: a template, its settings and
 * the pages as the renderer lays them out, over the whole screen. On narrow
 * screens the pages come first and the look is behind a button. Open while
 * `opened`; without a `source` yet it shows that the data is loading.
 * `onShare` leads from the chosen look to a link to the resume, anonymous when the pages are.
 * A manager of a company may print it without what names the person.
 * `look` is that of the profile, when the page around it has one; `anonymousFirst` opens it with the names hidden.
 * `picker` chooses what to print, above the template; `nothingToPrint` takes
 * the place of the form when there is no data at all.
 */
export function PrintDialog({
  opened,
  source,
  onClose,
  onShare,
  look,
  anonymousFirst,
  picker,
  nothingToPrint,
}: {
  opened: boolean;
  source: PrintSource | undefined;
  onClose: () => void;
  onShare?: (anonymous?: Anonymous) => void;
  look?: ReturnType<typeof useLook>;
  anonymousFirst?: boolean;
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
          look={look}
          anonymousFirst={anonymousFirst}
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
  look: ofProfile,
  anonymousFirst = false,
  picker,
  nothingToPrint,
}: {
  source: PrintSource | undefined;
  onShare: ((anonymous?: Anonymous) => void) | undefined;
  look: ReturnType<typeof useLook> | undefined;
  anonymousFirst: boolean | undefined;
  picker: ReactNode;
  nothingToPrint: ReactNode;
}) {
  const { tr } = useProfileT();
  const lastUsed = useTemplateChoice();
  const look = ofProfile ?? lastUsed;
  const { chosen } = look;
  const { printing, allowance, download } = usePdfDownload();
  const { manages } = useCompany();
  const [anonymous, setAnonymous] = useState<Anonymous | undefined>(anonymousFirst ? { alias: "" } : undefined);
  const {
    resume,
    latest,
    failed: anonymizingFailed,
    again,
  } = useAnonymousResume(source?.content, anonymous, chosen?.shown.language);
  // While it is made anonymous there is nothing to show, rather than the resume with the names
  const shown = anonymous ? resume : source && { data: source.content, brand: undefined };
  const request: PrintRequest | undefined =
    chosen && shown ? { ...chosen.request, data: shown.data, brand: shown.brand } : undefined;
  const ready = request !== undefined && (!anonymous || latest);

  const downloadPdf = () => {
    if (!ready || !source) return;
    void download(anonymous ? anonymousPdfName(request.data) : profilePdfName(source), request);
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
                onClick={() => onShare(anonymous)}
                disabled={!ready}
                visibleFrom="sm"
              >
                {tr("share.action")}
              </Button>
              <ActionIcon
                variant="default"
                size={36}
                onClick={() => onShare(anonymous)}
                disabled={!ready}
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
            disabled={!ready}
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
        <LookPanes
          look={look}
          content={source?.content}
          anonymous={anonymous !== undefined}
          picker={picker}
          options={
            manages && (
              <Stack gap="md">
                <AnonymousFields value={anonymous} onChange={setAnonymous} />
                {anonymous && resume && <ClientNames names={resume.names} onSaved={again} />}
              </Stack>
            )
          }
        >
          {anonymous && anonymizingFailed && (
            <Alert color="red" title={tr("company.anonymous.failed")} mb="md">
              <Button size="xs" variant="light" color="red" onClick={again}>
                {tr("lists.retry")}
              </Button>
            </Alert>
          )}
          {request ? (
            <>
              <PreviewHint allowance={allowance} />
              {anonymous && (
                <div className="mb-4">
                  <CheckNames />
                </div>
              )}
              <ResumePreview
                templateId={request.templateId}
                settings={request.settings ?? {}}
                data={request.data}
                brand={request.brand}
                title={tr("resumeEditor.previewTitle")}
                failedText={tr("resumeEditor.previewFailed")}
              />
            </>
          ) : (
            !anonymizingFailed && (
              <Center py="xl">
                <Loader />
              </Center>
            )
          )}
        </LookPanes>
      )}
    </div>
  );
}
