import { useState } from "react";
import { Button, Checkbox, Stack, Text } from "@mantine/core";
import { Modal } from "../../windows/windows";
import { setPreference } from "../../preferences/preferences";
import { useProfileT } from "../../profile-data/i18n";

type Props = {
  /** Nobody could tell whether the profile has links. */
  unknown: boolean;
  onSave: () => void;
  onSaveAsNew: () => void;
  /** Deletes the links first, so nobody sees what is saved. */
  onStopSharing: () => void;
  onClose: () => void;
};

/** Asked before a save that readers of the profile would see at once. Closing it saves nothing. */
export function SaveSharedDialog({ opened, ...props }: Props & { opened: boolean }) {
  const { tr } = useProfileT();
  return (
    <Modal opened={opened} onClose={props.onClose} title={tr(props.unknown ? "share.unknown.title" : "share.save.title")}>
      {/* Mounted only while open, so the checkbox starts empty */}
      <Choices {...props} />
    </Modal>
  );
}

function Choices({ unknown, onSave, onSaveAsNew, onStopSharing, onClose }: Props) {
  const { tr } = useProfileT();
  const [never, setNever] = useState(false);
  const choose = (action: () => void) => () => {
    if (never) setPreference("warnAboutReaders", false);
    onClose();
    action();
  };
  return (
    <Stack gap="md">
      <Text size="sm">{tr(unknown ? "share.unknown.text" : "share.save.text")}</Text>
      <Stack gap="xs">
        <Button onClick={choose(onSave)} data-autofocus>
          {tr("share.save.save")}
        </Button>
        <Button variant="default" onClick={choose(onSaveAsNew)}>
          {tr("profileEditor.saveAsNew")}
        </Button>
        <Button variant="light" color="red" onClick={choose(onStopSharing)}>
          {tr("share.save.stop")}
        </Button>
      </Stack>
      <Text size="xs" c="dimmed">
        {tr("share.save.hint")}
      </Text>
      <Checkbox
        checked={never}
        onChange={(event) => setNever(event.currentTarget.checked)}
        label={tr("share.save.never")}
        description={tr("share.save.neverHint")}
      />
    </Stack>
  );
}
