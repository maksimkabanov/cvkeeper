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
  Text,
} from "@mantine/core";
import { ProfileDataService } from "@repo/api-client";
import { CheckNames, ClientNames } from "../../company/client-names";
import { useAnonymousResume } from "../../company/use-anonymous-resume";
import { useProfileT } from "../../profile-data/i18n";
import type { JsonResume } from "../../profile-data/model/types";
import { LookPanes } from "../../resumes/components/look-panes";
import { ResumePreview } from "../../resumes/components/resume-preview";
import { useLook } from "../../resumes/components/use-template-choice";
import type { PrintChoice } from "../../resumes/model/print-choice";
import { lookOfProfile } from "../../resumes/model/profile-look";
import { ModalRoot } from "../../windows/windows";
import { withoutHidden, type LinkOptions, type Look } from "../api";

/** Above the window with the links, below the lists that open from fields (300). */
const Z_INDEX = 270;
const DRAWER_Z_INDEX = 280;

type Props = {
  profileId: string;
  options: LinkOptions;
  /** What the choice starts from. */
  look: Look;
  /** It starts from the look saved with the profile, once there is one. */
  follows: boolean;
  onApply: (look: Look) => void;
  onClose: () => void;
  /** Where it is not the look of a link: what it is called, and what to know before applying it. */
  title?: string;
  note?: string;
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

function LookForm({ profileId, options, look: initial, follows, onApply, onClose, title, note }: Props) {
  const { tr } = useProfileT();
  const [choice, setChoice] = useState<PrintChoice>();
  const { content, look: saved, failed, retry } = useSavedProfile(profileId);
  const look = useLook(choice ?? (follows ? saved : undefined) ?? initial, setChoice);
  // Not a look to choose from before it is known which one it is
  const chosen = content && look.chosen;
  const anonymizing = useAnonymousResume(
    content,
    options.anonymous ? { alias: options.alias } : undefined,
    chosen?.shown.language,
  );
  const { resume } = anonymizing;
  // The same request as for printing: the api cuts it as it does for readers
  const shown = options.anonymous
    ? resume
    : content && { data: withoutHidden(content, options.hidden), brand: undefined };

  return (
    // See `LookPanes` for what scrolls
    <div className="flex min-h-full flex-col lg:h-dvh">
      <ModalHeader className="shrink-0 gap-3 border-b border-border/60">
        <ModalTitle className="min-w-0 flex-1 truncate" fw={600}>
          {title ?? tr("share.lookTitle")}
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
      <LookPanes
        look={{ ...look, chosen: chosen || undefined }}
        content={shown && content}
        anonymous={options.anonymous}
        drawerZIndex={DRAWER_Z_INDEX}
        options={resume && <ClientNames names={resume.names} onSaved={anonymizing.again} />}
      >
        {note && (
          <Text size="sm" mb="md">
            {note}
          </Text>
        )}
        {options.anonymous && (
          <div className="mb-4">
            <CheckNames />
          </div>
        )}
        {chosen && shown ? (
          <ResumePreview
            {...chosen.request}
            data={shown.data}
            brand={shown.brand}
            title={tr("resumeEditor.previewTitle")}
            failedText={tr("resumeEditor.previewFailed")}
          />
        ) : anonymizing.failed ? (
          <Alert color="red" title={tr("company.anonymous.failed")}>
            <Button size="xs" variant="light" color="red" onClick={anonymizing.again}>
              {tr("lists.retry")}
            </Button>
          </Alert>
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
  const [saved, setSaved] = useState<{ content: JsonResume; look: PrintChoice | undefined }>();
  const [failed, setFailed] = useState(false);
  const load = useCallback(() => {
    let current = true;
    setFailed(false);
    ProfileDataService.profileDataControllerFindOne(id).then(
      (record) => current && setSaved({ content: record.content, look: lookOfProfile(record) }),
      () => current && setFailed(true),
    );
    return () => {
      current = false;
    };
  }, [id]);
  useEffect(load, [load]);
  return { ...saved, failed, retry: () => void load() };
}
