import { useState, type FormEvent } from "react";
import { Alert, Button, Checkbox, Group, NativeSelect, Stack, Text } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { AdminService } from "@repo/api-client";
import { Modal } from "../../windows/windows";
import { COMPANY_PLAN_CODES } from "../../plans/model/company-plans";
import { PERSON_PLAN_CODES } from "../../plans/model/offer";
import { statusOf } from "../../profile-data/api";
import { useAdminT } from "../i18n";
import { DurationField, type Duration } from "./duration-field";

export type GivenPlan = Awaited<ReturnType<typeof AdminService.adminControllerGivePlan>>[number];
type PlanCode = GivenPlan["plan"];


type Props = {
  user: { id: string; email?: string | null; plans: GivenPlan[]; company?: { name: string } | null };
  /** The plan the person asked for, chosen at first when it fits the account. */
  wanted?: PlanCode;
  /** The plans the account has after the change. */
  onChanged: (plans: GivenPlan[]) => void;
  onClose: () => void;
};

/** Gives an account, or the company it owns, a plan for free, in place of the one it has, or takes it away. */
export function PlanDialog({ user, wanted, onChanged, onClose }: Props) {
  const { tr } = useAdminT();
  const { company } = user;
  const codes: readonly PlanCode[] = company ? COMPANY_PLAN_CODES : PERSON_PLAN_CODES;
  const held = user.plans[0]?.plan;
  const [plan, setPlan] = useState<PlanCode>(
    wanted && codes.includes(wanted) ? wanted : (held ?? codes[0]!),
  );
  const [duration, setDuration] = useState<Duration>({ count: 1, unit: "MONTH" });
  const [endless, setEndless] = useState(false);
  const [busy, setBusy] = useState<"give" | "take">();
  const [failed, setFailed] = useState<"failed" | "wrongKind">();
  const email = user.email ?? "";

  const run = async (action: "give" | "take", work: () => Promise<GivenPlan[]>) => {
    setBusy(action);
    setFailed(undefined);
    try {
      onChanged(await work());
    } catch (error) {
      setFailed(statusOf(error) === 409 ? "wrongKind" : "failed");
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
  const take = (plan: PlanCode) =>
    void run("take", async () => {
      await AdminService.adminControllerTakePlanAway(user.id, plan);
      return [];
    });

  return (
    <Modal opened onClose={onClose} title={tr("admin.plans.title")} closeButtonProps={{ "aria-label": tr("common.close") }}>
      <form onSubmit={give}>
        <Stack gap="md">
          <Text size="sm" className="wrap-anywhere">{tr(company ? "admin.plans.companyText" : "admin.plans.text", { email, company: company?.name ?? "" })}</Text>
          <NativeSelect
            label={tr("admin.plans.plan")}
            data-autofocus
            value={plan}
            data={codes.map((code) => ({ value: code, label: tr(`plans.${code}.name`) }))}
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
          {failed && <Alert color="red">{tr(`admin.plans.${failed}`)}</Alert>}
          <Group justify="space-between">
            {held ? (
              <Button color="red" variant="light" loading={busy === "take"} disabled={busy !== undefined} onClick={() => take(held)}>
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
