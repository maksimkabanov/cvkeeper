import { lazy, Suspense, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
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
  const [busy, setBusy] = useState(false);
  const choice = (look && lookOfProfile({ look })) ?? preferenceOf("print");
  // Only for the names of what is chosen
  const { chosen } = useLook(choice, () => undefined);

  /** Whether it went well; tells the user in both cases. */
  const run = async (work: () => Promise<string>) => {
    setBusy(true);
    try {
      notifications.show({ color: "green", message: await work() });
      return true;
    } catch {
      notifications.show({ color: "red", message: tr("company.look.failed") });
      return false;
    } finally {
      setBusy(false);
    }
  };
  const store = (next: ProfileLook | null) =>
    run(async () => {
      await CompanyLookService.companyLookControllerSet({ look: next });
      putQueryData<ProfileLook | null>(client, KEY, next);
      return tr("company.brand.saved");
    });
  const apply = () =>
    modals.openConfirmModal({
      title: tr("company.look.apply"),
      children: <Text size="sm">{tr("company.look.applyText")}</Text>,
      labels: { confirm: tr("company.look.apply"), cancel: tr("company.cancel") },
      onConfirm: () =>
        void run(async () => {
          const { profiles } = await CompanyLookService.companyLookControllerApply();
          return tr("profiles.choice.done", { count: profiles });
        }),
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
                <Button variant="subtle" color="red" disabled={busy} onClick={() => void store(null)}>
                  {tr("company.look.remove")}
                </Button>
              </>
            )}
          </Group>
        </>
      )}
      {choosing && (
        <Suspense>
          <CompanyLookDialog look={choice} onChoose={store} onClose={() => setChoosing(false)} />
        </Suspense>
      )}
    </Stack>
  );
}
