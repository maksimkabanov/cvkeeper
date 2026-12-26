import { useEffect, useState } from "react";
import { Alert, Button, Center, Group, Loader, ModalCloseButton, ModalContent, ModalHeader, ModalTitle } from "@mantine/core";
import { useProfileT } from "../profile-data/i18n";
import type { JsonResume } from "../profile-data/model/types";
import { sampleResume } from "../resumes/api";
import { LookPanes } from "../resumes/components/look-panes";
import { ResumePreview } from "../resumes/components/resume-preview";
import { useLook } from "../resumes/components/use-template-choice";
import type { PrintChoice } from "../resumes/model/print-choice";
import type { ProfileLook } from "../resumes/model/profile-look";
import { ModalRoot } from "../windows/windows";

type Props = {
  /** What the choice starts from. */
  look: PrintChoice;
  /** Whether it was stored: else the dialog stays open with what was chosen. */
  onChoose: (look: ProfileLook) => Promise<boolean>;
  onClose: () => void;
};

/** Chooses the look of a company on a made-up resume, over the whole screen. Closing it changes nothing. */
export function CompanyLookDialog(props: Props) {
  return (
    <ModalRoot opened onClose={props.onClose} fullScreen>
      <ModalContent>
        <LookForm {...props} />
      </ModalContent>
    </ModalRoot>
  );
}

function LookForm({ look: initial, onChoose, onClose }: Props) {
  const { tr } = useProfileT();
  const [choice, setChoice] = useState(initial);
  const look = useLook(choice, setChoice);
  const [sample, setSample] = useState<JsonResume>();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!failed) sampleResume().then((resume) => setSample(resume as JsonResume), () => setFailed(true));
  }, [failed]);
  const [busy, setBusy] = useState(false);
  const { chosen } = look;

  const choose = async () => {
    if (!chosen) return;
    setBusy(true);
    if (await onChoose(chosen.request)) onClose();
    else setBusy(false);
  };

  return (
    // See `LookPanes` for what scrolls
    <div className="flex min-h-full flex-col lg:h-dvh">
      <ModalHeader className="shrink-0 gap-3 border-b border-border/60">
        <ModalTitle className="min-w-0 flex-1 truncate" fw={600}>
          {tr("company.look.title")}
        </ModalTitle>
        <Group gap="xs" wrap="nowrap" className="shrink-0">
          <Button disabled={!chosen} loading={busy} onClick={() => void choose()}>
            {tr("share.useLook")}
          </Button>
          <ModalCloseButton aria-label={tr("share.close")} />
        </Group>
      </ModalHeader>
      <LookPanes look={look} content={sample}>
        {failed ? (
          <Alert color="red" title={tr("resumeEditor.previewFailed")}>
            <Button size="xs" variant="light" color="red" onClick={() => setFailed(false)}>
              {tr("lists.retry")}
            </Button>
          </Alert>
        ) : chosen && sample ? (
          <ResumePreview
            {...chosen.request}
            data={sample}
            title={tr("resumeEditor.previewTitle")}
            failedText={tr("resumeEditor.previewFailed")}
          />
        ) : (
          <Center py="xl">
            <Loader />
          </Center>
        )}
      </LookPanes>
    </div>
  );
}
