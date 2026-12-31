import { useState } from "react";
import { Button, Group, Paper, Stack, Text } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { ExternalLink, Trash2 } from "lucide-react";
import { useMutation } from "@tanstack/react-query";
import { ResumeLinksService } from "@repo/api-client";
import { AddressToCopy } from "../../../components/address-to-copy";
import { statusOf } from "../../profile-data/api";
import { CheckNames } from "../../company/client-names";
import { useProfileT } from "../../profile-data/i18n";
import { hiddenChange, linkAddress, type LinkOptions, type Look, type ResumeLink } from "../api";
import { LinkName } from "./link-name";
import { ChangeLookButton } from "./change-look-button";
import { LinkOptionsFields } from "./link-options";

/** One link: its address, and its options, which are saved as they are changed. */
export function LinkCard({
  link,
  handleName,
  mayAnonymize,
  photo,
  templateName,
  onChange,
  onDeleted,
  onStale,
}: {
  link: ResumeLink;
  handleName: string | null;
  mayAnonymize: boolean;
  photo: Parameters<typeof LinkOptionsFields>[0]["photo"];
  templateName: string;
  onChange: (link: ResumeLink) => void;
  onDeleted: () => void;
  onStale: () => void;
}) {
  const { tr } = useProfileT();
  const [deleting, setDeleting] = useState(false);
  const address = linkAddress(link);

  const onError = (error: unknown) => {
    // Deleted on another device
    if (statusOf(error) === 404) onStale();
    notifications.show({ color: "red", message: tr("share.changeFailed") });
  };
  const { mutate: change, isPending: changing } = useMutation({
    mutationFn: ({ hidden, ...values }: Partial<LinkOptions & Look & Pick<ResumeLink, "followsProfile">>) =>
      ResumeLinksService.resumeLinksControllerUpdate(link.id, {
        ...values,
        ...(hidden && hiddenChange(link.hidden, hidden)),
      }),
    onSuccess: onChange,
    onError,
  });
  const { mutate: remove, isPending: removing } = useMutation({
    mutationFn: () => ResumeLinksService.resumeLinksControllerRemove(link.id),
    onSuccess: onDeleted,
    onError,
  });
  const busy = changing || removing;

  return (
    <Paper withBorder radius="lg" p="md">
      <Stack gap="md">
        {link.mine === false && (
          <Text size="sm">{tr(link.opens ? "share.ofColleague" : "share.ofColleagueClosed")}</Text>
        )}
        <AddressToCopy address={address}>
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
        </AddressToCopy>
        {handleName && (
          <LinkName
            // What a colleague or another device has changed shows here too
            key={link.name}
            link={link}
            handleName={handleName}
            onChange={onChange}
            onStale={onStale}
          />
        )}
        <LinkOptionsFields
          value={link}
          disabled={busy}
          mayAnonymize={mayAnonymize}
          photo={photo}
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
            <Button size="xs" color="red" loading={busy} onClick={() => remove()}>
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
