import { useState, type FormEvent } from "react";
import { Alert, Button, Checkbox, Group, NativeSelect, Stack, Text } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { AdminService } from "@repo/api-client";
import { Modal } from "../../windows/windows";
import { useAdminT } from "../i18n";
import { DurationField, type Duration } from "./duration-field";

export type GivenPlan = Awaited<ReturnType<typeof AdminService.adminControllerGivePlan>>[number];
type PlanCode = GivenPlan["plan"];

const CODES: readonly PlanCode[] = ["PLUS", "AI"];

type Props = {
  user: { id: string; email?: string | null; plans: GivenPlan[] };
  /** The plans the account has after the change. */
  onChanged: (plans: GivenPlan[]) => void;
  onClose: () => void;
};

/** Gives an account a plan for free, in place of the one it has, or takes it away. */
export function PlanDialog({ user, onChanged, onClose }: Props) {
  const { tr } = useAdminT();
  const [plan, setPlan] = useState<PlanCode>(user.plans[0]?.plan ?? "PLUS");
  const [duration, setDuration] = useState<Duration>({ count: 1, unit: "MONTH" });
  const [endless, setEndless] = useState(false);
  const [busy, setBusy] = useState<"give" | "take">();
  const [failed, setFailed] = useState(false);
  const email = user.email ?? "";

  const run = async (action: "give" | "take", work: () => Promise<GivenPlan[]>) => {
    setBusy(action);
    setFailed(false);
    try {
      onChanged(await work());
    } catch {
      setFailed(true);
      setBusy(undefined);
      return;
    }
    notifications.show({
      color: "green",
      message: tr(action === "give" ? "admin.plans.given" : "admin.plans.taken", { email }),
    });
    onClose();
  };

  const give = (event: FormEvent) => {
    event.preventDefault();
    void run("give", () =>
      AdminService.adminControllerGivePlan(user.id, { plan, ...(!endless && { duration }) }),
    );
  };
  const take = () =>
    void run("take", async () => {
      await AdminService.adminControllerTakePlanAway(user.id);
      return [];
    });

  return (
    <Modal opened onClose={onClose} title={tr("admin.plans.title")} closeButtonProps={{ "aria-label": tr("common.close") }}>
      <form onSubmit={give}>
        <Stack gap="md">
          <Text size="sm" className="wrap-anywhere">{tr("admin.plans.text", { email })}</Text>
          <NativeSelect
            label={tr("admin.plans.plan")}
            data-autofocus
            value={plan}
            data={CODES.map((code) => ({ value: code, label: tr(`plans.${code}.name`) }))}
            onChange={({ currentTarget }) => setPlan(currentTarget.value as PlanCode)}
          />
          <DurationField
            label={tr("admin.plans.duration")}
            value={duration}
            onChange={setDuration}
            disabled={endless}
          />
          <Checkbox
            label={tr("admin.plans.endless")}
            checked={endless}
            onChange={({ currentTarget }) => setEndless(currentTarget.checked)}
          />
          {failed && <Alert color="red">{tr("admin.plans.failed")}</Alert>}
          <Group justify="space-between">
            {user.plans.length > 0 ? (
              <Button color="red" variant="light" loading={busy === "take"} disabled={busy !== undefined} onClick={take}>
                {tr("admin.plans.take")}
              </Button>
            ) : (
              <span />
            )}
            <Button
              type="submit"
              loading={busy === "give"}
              disabled={busy !== undefined || (!endless && duration.count < 1)}
            >
              {tr("admin.plans.give")}
            </Button>
          </Group>
        </Stack>
      </form>
    </Modal>
  );
}
