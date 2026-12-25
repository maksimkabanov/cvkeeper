import { useState, type FormEvent } from "react";
import { Alert, Button, Group, NativeSelect, NumberInput, Stack, Text } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { AdminService } from "@repo/api-client";
import { Modal } from "../../windows/windows";
import { useCompany } from "../../company/use-company";
import { COMPANY_PLAN_CODES, isCompanyPlan } from "../../plans/model/company-plans";
import { PERSON_PLAN_CODES } from "../../plans/model/offer";
import { useAdminT } from "../i18n";
import { DurationField, type Duration } from "./duration-field";

export type AdminInvitation = Awaited<ReturnType<typeof AdminService.adminControllerAddPlanInvitation>>;
type PlanCode = AdminInvitation["plan"];

/** `INVITATION_USES_MAX` of auth. */
const USES_MAX = 10_000;

type Props = { onMade: (invitation: AdminInvitation) => void; onClose: () => void };

/** Makes a link that gives a plan for a time. */
export function InvitationDialog({ onMade, onClose }: Props) {
  const { tr } = useAdminT();
  // Nobody could accept one for a company where companies are off
  const companies = useCompany().status?.enabled;
  const codes: readonly PlanCode[] = [...PERSON_PLAN_CODES, ...(companies ? COMPANY_PLAN_CODES : [])];
  const [plan, setPlan] = useState<PlanCode>("PLUS");
  const [duration, setDuration] = useState<Duration>({ count: 1, unit: "MONTH" });
  const [maxUses, setMaxUses] = useState(1);
  const [openFor, setOpenFor] = useState<Duration>({ count: 1, unit: "MONTH" });
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  const make = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setFailed(false);
    try {
      onMade(await AdminService.adminControllerAddPlanInvitation({ plan, duration, maxUses, openFor }));
    } catch {
      setFailed(true);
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
            data={codes.map((code) => ({ value: code, label: tr(`plans.${code}.name`) }))}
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
          {failed && <Alert color="red">{tr("admin.invitations.makeFailed")}</Alert>}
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
