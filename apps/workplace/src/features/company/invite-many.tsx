import { Alert, Button, Group, Stack, Text } from "@mantine/core";
import { useMutation } from "@tanstack/react-query";
import { useProfileT } from "../profile-data/i18n";
import { EMPLOYEE_CHANGE } from "./employees";
import type { Invitee } from "./invitations";
import { InviteResult } from "./invite-result";
import { useInviting } from "./use-inviting";

type Props = {
  people: Invitee[];
  /** The names of those who were selected too, but have no email. */
  withoutEmail: string[];
  onClose: () => void;
  /** After the last invitation, however it went. */
  onDone: () => void;
};

/** Tells what an invitation to an account of the company means, and invites those selected in the list. */
export function InviteMany({ people, withoutEmail, onClose, onDone }: Props) {
  const { tr } = useProfileT();
  const { progress, report, invite } = useInviting();

  const { mutate: send, isPending: busy } = useMutation({
    mutationKey: EMPLOYEE_CHANGE,
    mutationFn: () => invite(people),
    onSuccess: onDone,
  });

  if (progress || report) {
    return (
      <Stack gap="md">
        <InviteResult progress={progress} report={report} />
        <Group justify="flex-end">
          <Button onClick={onClose} loading={busy}>
            {tr("company.inviteMany.close")}
          </Button>
        </Group>
      </Stack>
    );
  }

  return (
    <Stack gap="md">
      <Text size="sm">{tr("company.inviteMany.text")}</Text>
      {withoutEmail.length > 0 && (
        <Alert color="yellow" title={tr("company.inviteMany.withoutEmail", { count: withoutEmail.length })}>
          <Text size="sm" className="wrap-anywhere">
            {withoutEmail.join(", ")}
          </Text>
        </Alert>
      )}
      <Group justify="flex-end" gap="xs">
        <Button variant="default" onClick={onClose}>
          {tr("company.cancel")}
        </Button>
        <Button loading={busy} onClick={() => send()}>{tr("company.inviteMany.send", { count: people.length })}</Button>
      </Group>
    </Stack>
  );
}
