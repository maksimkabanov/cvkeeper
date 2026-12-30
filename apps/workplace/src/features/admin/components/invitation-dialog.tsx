import { useState, type FormEvent } from "react";
import { Alert, Button, Group, NativeSelect, NumberInput, Stack, Text } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { useMutation } from "@tanstack/react-query";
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

  const { mutate: make, isPending: busy, error } = useMutation({
    mutationFn: () => AdminService.adminControllerAddPlanInvitation({ plan, duration, maxUses, openFor }),
    onSuccess: (invitation) => {
      onMade(invitation);
      notifications.show({ color: "green", message: tr("admin.invitations.made") });
      onClose();
    },
  });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    make();
  };

  return (
    <Modal
      opened
      onClose={onClose}
      title={tr("admin.invitations.create")}
      closeButtonProps={{ "aria-label": tr("common.close") }}
    >
      <form onSubmit={submit}>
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
          {error && (
            <Alert color="red">
              {tr(statusOf(error) === 409 ? "admin.invitations.companiesOff" : "admin.invitations.makeFailed")}
            </Alert>
          )}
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
