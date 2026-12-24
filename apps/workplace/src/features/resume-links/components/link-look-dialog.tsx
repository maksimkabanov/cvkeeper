import { useCallback, useEffect, useState } from "react";
import {
  Alert,
  Button,
  Center,
  Group,
  Loader,
  ModalCloseButton,
  ModalContent,
  ModalHeader,
  ModalTitle,
} from "@mantine/core";
import { ProfileDataService } from "@repo/api-client";
import { useProfileT } from "../../profile-data/i18n";
import type { JsonResume } from "../../profile-data/model/types";
import { LookPanes } from "../../resumes/components/look-panes";
import { ResumePreview } from "../../resumes/components/resume-preview";
import { useLook } from "../../resumes/components/use-template-choice";
import type { PrintChoice } from "../../resumes/model/print-choice";
import { ModalRoot } from "../../windows/windows";
import { withoutHidden, type HideablePart, type Look } from "../api";

/** Above the window with the links, below the lists that open from fields (300). */
const Z_INDEX = 270;
const DRAWER_Z_INDEX = 280;

type Props = {
  profileId: string;
  hidden: HideablePart[];
  /** What the choice starts from. */
  look: Look;
  onApply: (look: Look) => void;
  onClose: () => void;
};

/**
 * Chooses how a link looks, over the whole screen, with the saved profile as its readers get it. How the user prints
 * stays as it is. Closing it changes nothing.
 */
export function LinkLookDialog({ opened, ...props }: Props & { opened: boolean }) {
  return (
    <ModalRoot opened={opened} onClose={props.onClose} fullScreen zIndex={Z_INDEX}>
      <ModalContent>
        {/* Inside the content, so each opening starts from the look of the link */}
        <LookForm {...props} />
      </ModalContent>
    </ModalRoot>
  );
}

function LookForm({ profileId, hidden, look: initial, onApply, onClose }: Props) {
  const { tr } = useProfileT();
  const [choice, setChoice] = useState<PrintChoice>(initial);
  const look = useLook(choice, setChoice);
  const { chosen } = look;
  const { content, failed, retry } = useSavedProfile(profileId);
  const shown = content && withoutHidden(content, hidden);

  return (
    // See `LookPanes` for what scrolls
    <div className="flex min-h-full flex-col lg:h-dvh">
      <ModalHeader className="shrink-0 gap-3 border-b border-border/60">
        <ModalTitle className="min-w-0 flex-1 truncate" fw={600}>
          {tr("share.lookTitle")}
        </ModalTitle>
        <Group gap="xs" wrap="nowrap" className="shrink-0">
          <Button
            disabled={!chosen}
            onClick={() => {
              if (!chosen) return;
              onApply(chosen.request);
              onClose();
            }}
          >
            {tr("share.useLook")}
          </Button>
          <ModalCloseButton aria-label={tr("share.close")} />
        </Group>
      </ModalHeader>
      <LookPanes look={look} content={shown} drawerZIndex={DRAWER_Z_INDEX}>
        {chosen && shown ? (
          <ResumePreview
            {...chosen.request}
            data={shown}
            title={tr("resumeEditor.previewTitle")}
            failedText={tr("resumeEditor.previewFailed")}
          />
        ) : failed ? (
          <Alert color="red" title={tr("resumeEditor.profileFailed")}>
            <Button size="xs" variant="light" color="red" onClick={retry}>
              {tr("lists.retry")}
            </Button>
          </Alert>
        ) : (
          <Center py="xl">
            <Loader />
          </Center>
        )}
      </LookPanes>
    </div>
  );
}

/** Readers see the profile as it was saved, whatever is on the screen of the editor. */
function useSavedProfile(id: string) {
  const [content, setContent] = useState<JsonResume>();
  const [failed, setFailed] = useState(false);
  const load = useCallback(() => {
    let current = true;
    setFailed(false);
    ProfileDataService.profileDataControllerFindOne(id).then(
      (record) => current && setContent(record.content),
      () => current && setFailed(true),
    );
    return () => {
      current = false;
    };
  }, [id]);
  useEffect(load, [load]);
  return { content, failed, retry: () => void load() };
}
