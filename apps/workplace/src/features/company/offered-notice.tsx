import { Alert, Button, Text } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { useMutation } from "@tanstack/react-query";
import { ProfileDraftsService } from "@repo/api-client";
import { statusOf } from "../profile-data/api";
import { useProfileT } from "../profile-data/i18n";
import type { OfferedProfile } from "./offered-profiles";

const COLORS = { DRAFT: "gray", PENDING: "blue", REJECTED: "yellow" } as const;

/** Tells the employee who sees the profile they offer and what became of it, and sends it or takes it back. */
export function OfferedNotice({
  offered,
  unsaved,
  disabled,
  onChanged,
  onOutdated,
}: {
  offered: OfferedProfile;
  unsaved: boolean;
  disabled: boolean;
  onChanged: (offered: OfferedProfile) => void;
  /** It is not as it was: decided on, or changed in another tab. */
  onOutdated: () => void;
}) {
  const { tr } = useProfileT();
  const { id, status, comment, updatedAt } = offered;
  const sent = status === "PENDING";

  const { mutate: act, isPending: busy } = useMutation({
    mutationFn: (withdraws: boolean) =>
      withdraws
        ? ProfileDraftsService.profileDraftsControllerWithdraw(id, { updatedAt })
        : ProfileDraftsService.profileDraftsControllerSend(id, { updatedAt }),
    onSuccess: (changed, withdraws) => {
      onChanged(changed);
      notifications.show({ color: "green", message: tr(`company.offered.${withdraws ? "withdrawn" : "sent"}`) });
    },
    onError: (error) => {
      const outdated = statusOf(error) === 409 || statusOf(error) === 404;
      notifications.show({
        color: outdated ? "yellow" : "red",
        message: tr(outdated ? "company.offered.changed" : "profiles.errorGeneric"),
      });
      if (outdated) onOutdated();
    },
  });

  return (
    <Alert color={COLORS[status]} title={tr(`company.offered.states.${status}`)}>
      {comment && (
        <Text size="sm" mb="xs" className="whitespace-pre-line wrap-anywhere">
          {tr("company.offered.comment", { comment })}
        </Text>
      )}
      <Text size="sm">{tr(`company.offered.texts.${status}`)}</Text>
      <Button
        mt="xs"
        size="xs"
        variant={sent ? "light" : "filled"}
        loading={busy}
        disabled={disabled || unsaved}
        onClick={() => act(sent)}
      >
        {tr(`company.offered.${sent ? "withdraw" : "send"}`)}
      </Button>
      {unsaved && (
        <Text size="xs" mt={4}>
          {tr("company.offered.saveFirst")}
        </Text>
      )}
    </Alert>
  );
}
