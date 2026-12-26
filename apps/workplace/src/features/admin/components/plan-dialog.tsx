import { useState, type FormEvent } from "react";
import { Alert, Button, Checkbox, Group, NativeSelect, Stack, Text } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { AdminService } from "@repo/api-client";
import { Modal } from "../../windows/windows";
import { COMPANY_PLAN_CODES, isCompanyPlan } from "../../plans/model/company-plans";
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
  const ofCompany = Boolean(company);
  // The best one first; without a company a plan of one may wait beside it
  const held = user.plans.find(({ plan }) => isCompanyPlan(plan) === ofCompany)?.plan;
  const waiting = ofCompany ? undefined : user.plans.find(({ plan }) => isCompanyPlan(plan))?.plan;
  const takeable = [held, waiting].filter((plan) => plan !== undefined);
  /** A change touches one kind of plans only. */
  const othersThan = (plan: PlanCode) => user.plans.filter((one) => isCompanyPlan(one.plan) !== isCompanyPlan(plan));
  const [plan, setPlan] = useState<PlanCode>(
    wanted && codes.includes(wanted) ? wanted : (held ?? codes[0]!),
  );
  const [duration, setDuration] = useState<Duration>({ count: 1, unit: "MONTH" });
  const [endless, setEndless] = useState(false);
  const [busy, setBusy] = useState<"give" | PlanCode>();
  const [failed, setFailed] = useState<"failed" | "wrongKind">();
  const email = user.email ?? "";

  const run = async (action: "give" | PlanCode, work: () => Promise<GivenPlan[]>) => {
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
    void run("give", async () => [
      ...(await AdminService.adminControllerGivePlan(user.id, { plan, ...(!endless && { duration }) })),
      ...othersThan(plan),
    ]);
  };
  const take = (plan: PlanCode) =>
    void run(plan, async () => {
      await AdminService.adminControllerTakePlanAway(user.id, plan);
      return othersThan(plan);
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
            <Group gap="xs">
              {takeable.map((code) => (
                <Button
                  key={code}
                  color="red"
                  variant="light"
                  loading={busy === code}
                  disabled={busy !== undefined}
                  onClick={() => take(code)}
                >
                  {/* Named when it is not the plan of the text above */}
                  {tr("admin.plans.take")}
                  {code === waiting && `: ${tr(`plans.${code}.name`)}`}
                </Button>
              ))}
            </Group>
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
