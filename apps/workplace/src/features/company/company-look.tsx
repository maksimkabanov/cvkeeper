import { lazy, Suspense, useCallback, useEffect, useState } from "react";
import { Alert, Button, Group, Loader, Stack, Text, Title } from "@mantine/core";
import { modals } from "@mantine/modals";
import { notifications } from "@mantine/notifications";
import { CompanyLookService } from "@repo/api-client";
import { preferenceOf } from "../preferences/preferences";
import { useProfileT } from "../profile-data/i18n";
import { useLook } from "../resumes/components/use-template-choice";
import { FONT_NAMES, LANGUAGE_NAMES, templateText } from "../resumes/model/settings";
import { lookOfProfile, type ProfileLook } from "../resumes/model/profile-look";

const CompanyLookDialog = lazy(() =>
  import("./company-look-dialog").then((dialog) => ({ default: dialog.CompanyLookDialog })),
);

/** The look new profiles of the company start with, for its owner. */
export function CompanyLook() {
  const { tr, locale } = useProfileT();
  /** Undefined until it loads. */
  const [look, setLook] = useState<ProfileLook | null>();
  const [failed, setFailed] = useState(false);
  const [choosing, setChoosing] = useState(false);
  const [busy, setBusy] = useState(false);
  const load = useCallback(() => {
    setFailed(false);
    CompanyLookService.companyLookControllerFind().then((answer) => setLook(answer.look), () => setFailed(true));
  }, []);
  useEffect(load, [load]);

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
      setLook(next);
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
        <Alert color="red" title={tr("company.look.loadFailed")}>
          <Button size="xs" variant="light" color="red" onClick={load}>
            {tr("lists.retry")}
          </Button>
        </Alert>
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
