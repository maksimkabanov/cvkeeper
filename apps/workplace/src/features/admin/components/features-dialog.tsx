import { useState, type FormEvent } from "react";
import { Alert, Button, Checkbox, Group, Stack, Text } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { AdminService } from "@repo/api-client";
import { Modal } from "../../windows/windows";
import { useAdminT } from "../i18n";

type AdminUser = Awaited<ReturnType<typeof AdminService.adminControllerUsers>>["items"][number];
export type Feature = AdminUser["features"][number];

/** Every rare tool there is. The type makes a new one of the api appear here. */
const FEATURES = Object.keys({ PROFILE_JSON: true } satisfies Record<Feature, true>) as Feature[];

type Props = {
  user: Pick<AdminUser, "id" | "email" | "features">;
  /** What the account has after the change. */
  onChanged: (features: Feature[]) => void;
  onClose: () => void;
};

/** Chooses the rare tools an account has besides what everybody has. */
export function FeaturesDialog({ user, onChanged, onClose }: Props) {
  const { tr } = useAdminT();
  /** May hold one this version of the page does not know yet: saving keeps it. */
  const [chosen, setChosen] = useState<Feature[]>(user.features);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const email = user.email ?? "";

  const save = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setFailed(false);
    try {
      await AdminService.adminControllerSetFeatures(user.id, { features: chosen });
    } catch {
      setFailed(true);
      setSaving(false);
      return;
    }
    onChanged(chosen);
    notifications.show({ color: "green", message: tr("admin.features.saved", { email }) });
    onClose();
  };

  return (
    <Modal opened onClose={onClose} title={tr("admin.features.title")} closeButtonProps={{ "aria-label": tr("common.close") }}>
      <form onSubmit={(event) => void save(event)}>
        <Stack gap="md">
          <Text size="sm" className="wrap-anywhere">{tr("admin.features.text", { email })}</Text>
          <Checkbox.Group value={chosen} onChange={(values) => setChosen(values as Feature[])} aria-label={tr("admin.features.title")}>
            <Stack gap="sm">
              {FEATURES.map((feature) => (
                <Checkbox
                  key={feature}
                  value={feature}
                  label={tr(`admin.features.${feature}.name`)}
                  description={tr(`admin.features.${feature}.text`)}
                />
              ))}
            </Stack>
          </Checkbox.Group>
          {failed && <Alert color="red">{tr("admin.features.failed")}</Alert>}
          <Group justify="flex-end">
            <Button type="submit" loading={saving}>
              {tr("admin.features.save")}
            </Button>
          </Group>
        </Stack>
      </form>
    </Modal>
  );
}
