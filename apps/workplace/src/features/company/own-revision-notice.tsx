import { useState } from "react";
import { Alert, Button, Group, Text } from "@mantine/core";
import { modals } from "@mantine/modals";
import { notifications } from "@mantine/notifications";
import { RevisionsService } from "@repo/api-client";
import { useProfileT } from "../profile-data/i18n";
import type { JsonResume } from "../profile-data/model/types";
import type { OwnRevision } from "./working-copy";

/** Tells the employee what became of their changes, or that the company decides on them. */
export function OwnRevisionNotice({
  profileId,
  revision,
  disabled,
  onWithdrawn,
  onContinue,
}: {
  profileId: string;
  revision: OwnRevision | null;
  disabled: boolean;
  /** Nothing of theirs is left at the company: the editor loads the profile again. */
  onWithdrawn: () => void;
  /** Puts the refused text into the editor. */
  onContinue: (content: JsonResume) => void;
}) {
  const { tr } = useProfileT();
  const [busy, setBusy] = useState(false);

  const withdraw = async () => {
    setBusy(true);
    try {
      await RevisionsService.revisionsControllerWithdraw(profileId);
    } catch {
      // Decided meanwhile, or no answer: what is there now tells
      notifications.show({ color: "yellow", message: tr("company.propose.withdrawFailed") });
    }
    setBusy(false);
    onWithdrawn();
  };

  if (revision?.status === "PENDING") {
    return (
      <Alert color="blue" title={tr("company.propose.waiting")}>
        <Text size="sm">{tr("company.propose.waitingText")}</Text>
        <Button
          mt="xs"
          size="xs"
          variant="light"
          loading={busy}
          disabled={disabled}
          onClick={() =>
            modals.openConfirmModal({
              title: tr("company.propose.withdrawTitle"),
              children: <Text size="sm">{tr("company.propose.withdrawText")}</Text>,
              labels: { confirm: tr("company.propose.withdraw"), cancel: tr("company.cancel") },
              confirmProps: { color: "red" },
              onConfirm: () => void withdraw(),
            })
          }
        >
          {tr("company.propose.withdraw")}
        </Button>
      </Alert>
    );
  }
  const refused = revision?.status === "REJECTED" ? revision.content : null;
  if (refused) {
    return (
      <Alert color="yellow" title={tr("company.propose.refused")}>
        <Text size="sm">{tr("company.propose.refusedText")}</Text>
        <Group gap="xs" mt="xs">
          <Button size="xs" variant="light" disabled={disabled || busy} onClick={() => onContinue(refused)}>
            {tr("company.propose.continue")}
          </Button>
          <Button size="xs" variant="default" loading={busy} disabled={disabled} onClick={() => void withdraw()}>
            {tr("company.propose.forget")}
          </Button>
        </Group>
      </Alert>
    );
  }
  return <Alert color="gray">{tr("company.propose.hint")}</Alert>;
}
