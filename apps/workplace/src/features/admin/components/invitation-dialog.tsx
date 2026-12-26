import { useState, type FormEvent } from "react";
import { Alert, Button, Group, NativeSelect, NumberInput, Stack, Text } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { AdminService } from "@repo/api-client";
import { Modal } from "../../windows/windows";
import { COMPANY_PLAN_CODES, isCompanyPlan } from "../../plans/model/company-plans";
import { PERSON_PLAN_CODES } from "../../plans/model/offer";
import { statusOf } from "../../profile-data/api";
import { useAdminT } from "../i18n";
import { DurationField, type Duration } from "./duration-field";

export type AdminInvitation = Awaited<ReturnType<typeof AdminService.adminControllerAddPlanInvitation>>;
type PlanCode = AdminInvitation["plan"];

const PLAN_CODES: readonly PlanCode[] = [...PERSON_PLAN_CODES, ...COMPANY_PLAN_CODES];

/** `INVITATION_USES_MAX` of auth. */
const USES_MAX = 10_000;

type Props = {
  /** Chosen at first. */
  initialPlan?: PlanCode;
  onMade: (invitation: AdminInvitation) => void;
  onClose: () => void;
};

/** Makes a link that gives a plan for a time. */
export function InvitationDialog({ initialPlan = "PLUS", onMade, onClose }: Props) {
  const { tr } = useAdminT();
  const [plan, setPlan] = useState<PlanCode>(initialPlan);
  const [duration, setDuration] = useState<Duration>({ count: 1, unit: "MONTH" });
  const [maxUses, setMaxUses] = useState(1);
  const [openFor, setOpenFor] = useState<Duration>({ count: 1, unit: "MONTH" });
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState<"makeFailed" | "companiesOff">();

  const make = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setFailed(undefined);
    try {
      onMade(await AdminService.adminControllerAddPlanInvitation({ plan, duration, maxUses, openFor }));
    } catch (error) {
      setFailed(statusOf(error) === 409 ? "companiesOff" : "makeFailed");
      setBusy(false);
      return;
    }
    notifications.show({ color: "green", message: tr("admin.invitations.made") });
    onClose();
  };

  return (
    <Modal
      opened
      onClose={onClose}
      title={tr("admin.invitations.create")}
      closeButtonProps={{ "aria-label": tr("common.close") }}
    >
      <form onSubmit={(event) => void make(event)}>
        <Stack gap="md">
          <Text size="sm">{tr("admin.invitations.text")}</Text>
          <NativeSelect
            label={tr("admin.plans.plan")}
            data-autofocus
            value={plan}
            data={PLAN_CODES.map((code) => ({ value: code, label: tr(`plans.${code}.name`) }))}
            onChange={({ currentTarget }) => setPlan(currentTarget.value as PlanCode)}
          />
          {isCompanyPlan(plan) && <Text size="sm">{tr("admin.invitations.companyText")}</Text>}
          <DurationField label={tr("admin.invitations.duration")} value={duration} onChange={setDuration} />
          <NumberInput
            label={tr("admin.invitations.maxUses")}
            min={1}
            max={USES_MAX}
            clampBehavior="strict"
            allowDecimal={false}
            value={maxUses}
            onChange={(count) => setMaxUses(Number(count))}
          />
          <DurationField label={tr("admin.invitations.openFor")} value={openFor} onChange={setOpenFor} />
          {failed && <Alert color="red">{tr(`admin.invitations.${failed}`)}</Alert>}
          <Group justify="flex-end">
            <Button
              type="submit"
              loading={busy}
              disabled={duration.count < 1 || maxUses < 1 || openFor.count < 1}
            >
              {tr("admin.invitations.make")}
            </Button>
          </Group>
        </Stack>
      </form>
    </Modal>
  );
}
