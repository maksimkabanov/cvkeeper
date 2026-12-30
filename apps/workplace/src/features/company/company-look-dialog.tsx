import { useEffect, useState } from "react";
import { Button, Group, ModalCloseButton, ModalContent, ModalHeader, ModalTitle } from "@mantine/core";
import { LoadFailed } from "../../components/load-failed";
import { PageLoader } from "../../components/page-loader";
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
  /** The choice is being stored. */
  busy: boolean;
  /** Stores it and closes the dialog, which stays open with what was chosen when that fails. */
  onChoose: (look: ProfileLook) => void;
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

function LookForm({ look: initial, busy, onChoose }: Props) {
  const { tr } = useProfileT();
  const [choice, setChoice] = useState(initial);
  const look = useLook(choice, setChoice);
  const [sample, setSample] = useState<JsonResume>();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!failed) sampleResume().then((resume) => setSample(resume as JsonResume), () => setFailed(true));
  }, [failed]);
  const { chosen } = look;

  return (
    // See `LookPanes` for what scrolls
    <div className="flex min-h-full flex-col lg:h-dvh">
      <ModalHeader className="shrink-0 gap-3 border-b border-border/60">
        <ModalTitle className="min-w-0 flex-1 truncate" fw={600}>
          {tr("company.look.title")}
        </ModalTitle>
        <Group gap="xs" wrap="nowrap" className="shrink-0">
          <Button disabled={!chosen} loading={busy} onClick={() => chosen && onChoose(chosen.request)}>
            {tr("share.useLook")}
          </Button>
          <ModalCloseButton aria-label={tr("share.close")} />
        </Group>
      </ModalHeader>
      <LookPanes look={look} content={sample}>
        {failed ? (
          <LoadFailed title={tr("resumeEditor.previewFailed")} onRetry={() => setFailed(false)} />
        ) : chosen && sample ? (
          <ResumePreview
            {...chosen.request}
            data={sample}
            title={tr("resumeEditor.previewTitle")}
            failedText={tr("resumeEditor.previewFailed")}
          />
        ) : (
          <PageLoader />
        )}
      </LookPanes>
    </div>
  );
}
