import { useCallback, useEffect, useState } from "react";
import { Anchor, Button, Stack, Text } from "@mantine/core";
import { ExperienceService } from "@repo/api-client";
import { History } from "lucide-react";
import { Link } from "react-router";
import { LoadFailed } from "../../components/load-failed";
import { PageLoader } from "../../components/page-loader";
import { finishTyping } from "../profile-data/components/finish-typing";
import { useProfileT } from "../profile-data/i18n";
import type { JsonResume } from "../profile-data/model/types";
import { Modal } from "../windows/windows";
import { offersOf } from "./model/pick";
import { PickEntries } from "./pick-window";

/** Above the form of an entry on the page (300). */
const Z_INDEX = 350;

type Props = {
  /** The resume as it is on the screen. */
  into: JsonResume;
  disabled?: boolean;
  onAdd: (content: JsonResume) => void;
};

/** The button of the editor that copies entries, or single points of them, from the history into the resume. */
export function FromExperience({ into, disabled, onAdd }: Props) {
  const { tr } = useProfileT();
  const [opened, setOpened] = useState(false);
  const close = () => setOpened(false);
  return (
    <>
      <Button
        variant="default"
        size="xs"
        leftSection={<History size={14} />}
        disabled={disabled}
        onClick={() => {
          // What is being typed belongs to the resume the history is compared with
          finishTyping();
          setOpened(true);
        }}
        className="max-md:min-w-0 max-md:px-1.5 pointer-coarse:h-10"
      >
        {tr("experience.fromExperience")}
      </Button>
      <Modal
        opened={opened}
        onClose={close}
        size="lg"
        zIndex={Z_INDEX}
        title={tr("experience.fromExperience")}
        closeButtonProps={{ "aria-label": tr("experience.close") }}
      >
        <PickFromHistory into={into} onAdd={onAdd} onClose={close} />
      </Modal>
    </>
  );
}

function PickFromHistory({ into, onAdd, onClose }: Omit<Props, "disabled"> & { onClose: () => void }) {
  const { tr } = useProfileT();
  const [history, setHistory] = useState<JsonResume>();
  const [failed, setFailed] = useState(false);

  const load = useCallback(() => {
    let isCurrent = true;
    setFailed(false);
    ExperienceService.experienceControllerFind().then(
      ({ content }) => isCurrent && setHistory(content as JsonResume),
      () => isCurrent && setFailed(true),
    );
    return () => {
      isCurrent = false;
    };
  }, []);
  useEffect(() => load(), [load]);

  if (failed) return <LoadFailed title={tr("experience.loadFailed")} onRetry={load} />;
  if (!history) return <PageLoader />;
  const isEmpty = offersOf(history, {}).length === 0;
  return (
    <Stack gap="md">
      <Text size="sm" c={isEmpty ? undefined : "dimmed"}>
        {tr(isEmpty ? "experience.empty" : "experience.fromExperienceHint")}
      </Text>
      {isEmpty ? (
        <Anchor component={Link} to="/experience" size="sm">
          {tr("experience.open")}
        </Anchor>
      ) : (
        <PickEntries source={history} into={into} onAdd={onAdd} onClose={onClose} />
      )}
    </Stack>
  );
}
