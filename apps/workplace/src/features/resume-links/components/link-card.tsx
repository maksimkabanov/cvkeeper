import { useState } from "react";
import { Button, Group, Paper, Stack, Text, TextInput } from "@mantine/core";
import { useClipboard } from "@mantine/hooks";
import { notifications } from "@mantine/notifications";
import { Check, Copy, ExternalLink, Trash2 } from "lucide-react";
import { ResumeLinksService } from "@repo/api-client";
import { statusOf } from "../../profile-data/api";
import { CheckNames } from "../../company/client-names";
import { useProfileT } from "../../profile-data/i18n";
import { hiddenChange, linkAddress, type LinkOptions, type Look, type ResumeLink } from "../api";
import { ChangeLookButton } from "./change-look-button";
import { LinkOptionsFields } from "./link-options";

/** One link: its address, and its options, which are saved as they are changed. */
export function LinkCard({
  link,
  mayAnonymize,
  templateName,
  onChange,
  onDeleted,
  onStale,
}: {
  link: ResumeLink;
  mayAnonymize: boolean;
  templateName: string;
  onChange: (link: ResumeLink) => void;
  onDeleted: () => void;
  onStale: () => void;
}) {
  const { tr } = useProfileT();
  const clipboard = useClipboard();
  const [busy, setBusy] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const address = linkAddress(link.code);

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
  const change = ({ hidden, ...values }: Partial<LinkOptions & Look & Pick<ResumeLink, "followsProfile">>) =>
    void run(async () =>
      onChange(
        await ResumeLinksService.resumeLinksControllerUpdate(link.id, {
          ...values,
          ...(hidden && hiddenChange(link.hidden, hidden)),
        }),
      ),
    );
  const remove = () =>
    void run(async () => {
      await ResumeLinksService.resumeLinksControllerRemove(link.id);
      onDeleted();
    });

  return (
    <Paper withBorder radius="lg" p="md">
      <Stack gap="md">
        {link.mine === false && (
          <Text size="sm">{tr(link.opens ? "share.ofColleague" : "share.ofColleagueClosed")}</Text>
        )}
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
        <LinkOptionsFields
          value={link}
          disabled={busy}
          mayAnonymize={mayAnonymize}
          whenLeft
          onChange={change}
        />
        {link.anonymous && <CheckNames />}
        <Group justify="space-between" gap="sm">
          <Group gap="xs">
            <Text size="sm" c="dimmed">
              {link.followsProfile ? tr("share.follows") : tr("share.template", { template: templateName })}
            </Text>
            <ChangeLookButton
              profileId={link.profileDataId}
              options={link}
              look={link}
              follows={link.followsProfile}
              disabled={busy}
              onApply={(look) => change({ ...look, followsProfile: false })}
            />
            {!link.followsProfile && (
              <Button
                size="xs"
                variant="subtle"
                className="pointer-coarse:min-h-10"
                disabled={busy}
                onClick={() => change({ followsProfile: true })}
              >
                {tr("share.follow")}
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
