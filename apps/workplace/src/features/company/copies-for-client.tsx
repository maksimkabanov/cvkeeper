import { useState } from "react";
import { Alert, Button, Group, Stack, Text, TextInput } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { useMutation } from "@tanstack/react-query";
import { ProfileDataService } from "@repo/api-client";
import { usePlanOffer } from "../plans/offer-context";
import { profileLimitOf, statusOf } from "../profile-data/api";
import { useProfileT } from "../profile-data/i18n";
import { projectSchema } from "../profile-data/model/schema";
import { Modal } from "../windows/windows";

/** Asks for the client and copies the chosen profiles; mounted while it is open. */
export function CopiesForClient({
  profileIds,
  onClose,
  onSend,
}: {
  profileIds: string[];
  onClose: () => void;
  /** The copies are asked for; what it returns is called with whether the list has changed. */
  onSend: () => (changed: boolean) => void;
}) {
  const { tr } = useProfileT();
  const { offerPlans } = usePlanOffer();
  const [client, setClient] = useState("");
  const [problem, setProblem] = useState<string>();
  const project = client.trim();

  const { mutate: copy, isPending: busy } = useMutation({
    mutationFn: async (named: string) => {
      const finish = onSend();
      try {
        const { profiles } = await ProfileDataService.profileDataControllerDuplicateMany({ profileIds, project: named });
        finish(true);
        return profiles;
      } catch (error) {
        // When some are gone the list still shows them
        finish(statusOf(error) === 404);
        throw error;
      }
    },
    onMutate: () => setProblem(undefined),
    onSuccess: (profiles, named) => {
      notifications.show({ color: "green", message: tr("company.copies.done", { count: profiles, client: named }) });
      onClose();
    },
    onError: (error) => {
      if (statusOf(error) === 404) {
        notifications.show({ color: "red", message: tr("company.copies.gone") });
        return onClose();
      }
      const limit = profileLimitOf(error);
      if (limit === undefined) return setProblem(tr("profiles.errorGeneric"));
      const reason = tr("company.copies.limit", { count: profileIds.length, limit });
      setProblem(reason);
      offerPlans("PROFILES", reason);
    },
  });

  return (
    <Modal opened onClose={() => !busy && onClose()} title={tr("company.copies.title")} transitionProps={{ duration: 0 }}>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (project && !busy) copy(project);
        }}
      >
        <Stack gap="md">
          <Text size="sm">{tr("company.copies.text", { count: profileIds.length })}</Text>
          <TextInput
            data-autofocus
            label={tr("company.copies.client")}
            value={client}
            onChange={(event) => setClient(event.currentTarget.value)}
            readOnly={busy}
            maxLength={projectSchema.maxLength}
          />
          {problem && (
            <Alert color="yellow" role="alert">
              {problem}
            </Alert>
          )}
          <Group justify="flex-end" gap="xs">
            <Button variant="default" onClick={onClose} disabled={busy}>
              {tr("profiles.cancel")}
            </Button>
            <Button type="submit" disabled={!project} loading={busy}>
              {tr("profiles.duplicate")}
            </Button>
          </Group>
        </Stack>
      </form>
    </Modal>
  );
}
