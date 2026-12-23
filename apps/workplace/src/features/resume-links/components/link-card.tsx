import { useState } from "react";
import { Button, Group, Paper, Stack, Text, TextInput } from "@mantine/core";
import { useClipboard } from "@mantine/hooks";
import { notifications } from "@mantine/notifications";
import { Check, Copy, ExternalLink, Trash2 } from "lucide-react";
import { ResumeLinksService } from "@repo/api-client";
import { statusOf } from "../../profile-data/api";
import { useProfileT } from "../../profile-data/i18n";
import { sameJson } from "../../profile-data/model/document";
import type { PrintRequest } from "../../resumes/api";
import { linkAddress, type ResumeLink } from "../api";
import { LinkOptionsFields } from "./link-options";

type Look = Pick<PrintRequest, "templateId" | "settings">;

/** One link: its address, and its options, which are saved as they are changed. */
export function LinkCard({
  link,
  templateName,
  look,
  onChange,
  onDeleted,
  onStale,
}: {
  link: ResumeLink;
  templateName: string;
  /** How the user prints now, which the link may take over. */
  look: Look | undefined;
  onChange: (link: ResumeLink) => void;
  onDeleted: () => void;
  onStale: () => void;
}) {
  const { tr } = useProfileT();
  const clipboard = useClipboard();
  const [busy, setBusy] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const address = linkAddress(link.code);
  const otherLook =
    look !== undefined &&
    !sameJson(
      { templateId: link.templateId, settings: link.settings },
      { templateId: look.templateId, settings: look.settings },
    );

  const run = async (request: () => Promise<void>) => {
    setBusy(true);
    try {
      await request();
    } catch (error) {
      // Deleted on another device
      if (statusOf(error) === 404) onStale();
      notifications.show({ color: "red", message: tr("share.changeFailed") });
    } finally {
      setBusy(false);
    }
  };
  const change = (values: Parameters<typeof ResumeLinksService.resumeLinksControllerUpdate>[1]) =>
    void run(async () => onChange(await ResumeLinksService.resumeLinksControllerUpdate(link.id, values)));
  const remove = () =>
    void run(async () => {
      await ResumeLinksService.resumeLinksControllerRemove(link.id);
      onDeleted();
    });

  return (
    <Paper withBorder radius="lg" p="md">
      <Stack gap="md">
        <Group gap="xs" align="flex-end">
          <TextInput
            label={tr("share.address")}
            value={address}
            readOnly
            onFocus={(event) => event.currentTarget.select()}
            className="min-w-0 flex-[1_1_14rem]"
          />
          <Button
            leftSection={clipboard.copied ? <Check size={16} /> : <Copy size={16} />}
            onClick={() => clipboard.copy(address)}
          >
            {tr(clipboard.copied ? "share.copied" : "share.copy")}
          </Button>
          <Button
            component="a"
            href={address}
            target="_blank"
            rel="noopener"
            variant="default"
            leftSection={<ExternalLink size={16} />}
          >
            {tr("share.open")}
          </Button>
        </Group>
        <LinkOptionsFields value={link} disabled={busy} onChange={change} />
        <Group justify="space-between" gap="sm">
          <Group gap="xs">
            <Text size="sm" c="dimmed">
              {tr("share.template", { template: templateName })}
            </Text>
            {otherLook && (
              <Button size="xs" variant="light" disabled={busy} onClick={() => change(look)}>
                {tr("share.useLook")}
              </Button>
            )}
          </Group>
          {!deleting && (
            <Button
              size="xs"
              variant="subtle"
              color="red"
              leftSection={<Trash2 size={14} />}
              onClick={() => setDeleting(true)}
            >
              {tr("share.delete")}
            </Button>
          )}
        </Group>
        {deleting && (
          <Group gap="xs" role="alert">
            <Text size="sm" className="flex-[1_1_14rem]">
              {tr("share.deleteText")}
            </Text>
            <Button size="xs" color="red" loading={busy} onClick={remove}>
              {tr("share.delete")}
            </Button>
            <Button size="xs" variant="default" onClick={() => setDeleting(false)}>
              {tr("profiles.cancel")}
            </Button>
          </Group>
        )}
      </Stack>
    </Paper>
  );
}
