import { Button, Stack, Text } from "@mantine/core";
import { Modal } from "../../windows/windows";
import { useProfileT } from "../i18n";

/**
 * Asked when a save was refused because the profile was saved elsewhere
 * meanwhile. Closing it changes nothing: the text stays in the form, unsaved.
 */
export function SaveConflictDialog({
  storedAt,
  onLoad,
  onOverwrite,
  onClose,
  proposes = false,
  title,
}: {
  /** When the stored version was saved; the dialog is open while it is set. */
  storedAt: string | undefined;
  onLoad: () => void;
  onOverwrite: () => void;
  onClose: () => void;
  /** An employee sends changes: the company has decided or changed its version, or they went on in another tab. */
  proposes?: boolean;
  /** When it is no profile that was changed. */
  title?: string;
}) {
  const { tr, locale } = useProfileT();
  const texts = proposes ? "company.propose.conflict" : "profileEditor.conflict";
  const date =
    storedAt &&
    new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "medium" }).format(
      new Date(storedAt),
    );

  return (
    <Modal
      opened={storedAt !== undefined}
      onClose={onClose}
      title={title ?? tr("profileEditor.conflict.title")}
      // Nothing to show while it fades out
      transitionProps={{ duration: 0 }}
    >
      <Stack gap="md">
        <Text size="sm">{tr(`${texts}.text`, { date: date ?? "" })}</Text>
        <Stack gap="xs">
          <Button variant="default" onClick={onClose} data-autofocus>
            {tr("profileEditor.conflict.keep")}
          </Button>
          <Button variant="default" onClick={onLoad}>
            {tr("profileEditor.conflict.load")}
          </Button>
          <Button variant="light" color="red" onClick={onOverwrite}>
            {tr(`${texts}.overwrite`)}
          </Button>
        </Stack>
        <Text size="xs" c="dimmed">
          {tr(`${texts}.hint`)}
        </Text>
      </Stack>
    </Modal>
  );
}
