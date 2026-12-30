import { lazy, Suspense, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button, Group, Loader, Stack, Text, Title } from "@mantine/core";
import { modals } from "@mantine/modals";
import { notifications } from "@mantine/notifications";
import { CompanyLookService } from "@repo/api-client";
import { LoadFailed } from "../../components/load-failed";
import { preferenceOf } from "../preferences/preferences";
import { useProfileT } from "../profile-data/i18n";
import { putQueryData } from "../queries/query-changes";
import { useLook } from "../resumes/components/use-template-choice";
import { FONT_NAMES, LANGUAGE_NAMES, templateText } from "../resumes/model/settings";
import { lookOfProfile, type ProfileLook } from "../resumes/model/profile-look";

const CompanyLookDialog = lazy(() =>
  import("./company-look-dialog").then((dialog) => ({ default: dialog.CompanyLookDialog })),
);

const KEY = ["company", "look"];

/** The look new profiles of the company start with, for its owner. */
export function CompanyLook() {
  const { tr, locale } = useProfileT();
  const client = useQueryClient();
  /** Undefined until it loads; null when the owner has chosen none. */
  const { data: look, isError: failed, refetch } = useQuery({
    queryKey: KEY,
    queryFn: async (): Promise<ProfileLook | null> => (await CompanyLookService.companyLookControllerFind()).look,
  });
  const [choosing, setChoosing] = useState(false);
  const choice = (look && lookOfProfile({ look })) ?? preferenceOf("print");
  // Only for the names of what is chosen
  const { chosen } = useLook(choice, () => undefined);

  const onError = () => notifications.show({ color: "red", message: tr("company.look.failed") });
  const storing = useMutation({
    mutationFn: (next: ProfileLook | null) => CompanyLookService.companyLookControllerSet({ look: next }),
    onSuccess: (_, next) => {
      putQueryData<ProfileLook | null>(client, KEY, next);
      notifications.show({ color: "green", message: tr("company.brand.saved") });
    },
    onError,
  });
  const applying = useMutation({
    mutationFn: () => CompanyLookService.companyLookControllerApply(),
    onSuccess: ({ profiles }) =>
      notifications.show({ color: "green", message: tr("profiles.choice.done", { count: profiles }) }),
    onError,
  });
  const busy = storing.isPending || applying.isPending;

  const apply = () =>
    modals.openConfirmModal({
      title: tr("company.look.apply"),
      children: <Text size="sm">{tr("company.look.applyText")}</Text>,
      labels: { confirm: tr("company.look.apply"), cancel: tr("company.cancel") },
      onConfirm: () => applying.mutate(),
    });

  return (
    <Stack gap="sm" className="w-full">
      <Title order={3} size="h5">{tr("company.look.title")}</Title>
      <Text size="sm">{tr("company.look.text")}</Text>
      {failed ? (
        <LoadFailed title={tr("company.look.loadFailed")} onRetry={() => void refetch()} />
      ) : look === undefined ? (
        <Loader size="sm" />
      ) : (
        <>
          {look && chosen && (
            <Group gap={8}>
              <span className="size-3 rounded-full" style={{ background: chosen.shown.accentColor }} />
              <Text size="sm" fw={600}>
                {[
                  templateText(chosen.template, locale).name,
                  FONT_NAMES[chosen.shown.font],
                  LANGUAGE_NAMES[chosen.shown.language],
                ].join(" · ")}
              </Text>
            </Group>
          )}
          <Group gap="sm">
            <Button variant="default" disabled={busy} onClick={() => setChoosing(true)}>
              {tr(look ? "company.look.change" : "company.look.choose")}
            </Button>
            {look && (
              <>
                <Button variant="default" disabled={busy} onClick={apply}>
                  {tr("company.look.apply")}
                </Button>
                <Button variant="subtle" color="red" disabled={busy} onClick={() => storing.mutate(null)}>
                  {tr("company.look.remove")}
                </Button>
              </>
            )}
          </Group>
        </>
      )}
      {choosing && (
        <Suspense>
          <CompanyLookDialog
            look={choice}
            busy={storing.isPending}
            onChoose={(next) => storing.mutate(next, { onSuccess: () => setChoosing(false) })}
            onClose={() => setChoosing(false)}
          />
        </Suspense>
      )}
    </Stack>
  );
}
