import { Alert, Button, Group, NativeSelect, NumberInput, Stack, Text } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { useMutation } from "@tanstack/react-query";
import { Controller, useForm, useWatch } from "react-hook-form";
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

type Fields = { plan: PlanCode; duration: Duration; maxUses: number; openFor: Duration };

type Props = {
  /** Chosen at first. */
  initialPlan?: PlanCode;
  onMade: (invitation: AdminInvitation) => void;
  onClose: () => void;
};

/** Makes a link that gives a plan for a time. */
export function InvitationDialog({ initialPlan = "PLUS", onMade, onClose }: Props) {
  const { tr } = useAdminT();
  const { handleSubmit, control } = useForm<Fields>({
    defaultValues: {
      plan: initialPlan,
      duration: { count: 1, unit: "MONTH" },
      maxUses: 1,
      openFor: { count: 1, unit: "MONTH" },
    },
  });
  const [plan, duration, maxUses, openFor] = useWatch({ control, name: ["plan", "duration", "maxUses", "openFor"] });

  const { mutate: make, isPending: busy, error } = useMutation({
    mutationFn: (fields: Fields) => AdminService.adminControllerAddPlanInvitation(fields),
    onSuccess: (invitation) => {
      onMade(invitation);
      notifications.show({ color: "green", message: tr("admin.invitations.made") });
      onClose();
    },
  });

  return (
    <Modal
      opened
      onClose={onClose}
      title={tr("admin.invitations.create")}
      closeButtonProps={{ "aria-label": tr("common.close") }}
    >
      <form onSubmit={(event) => void handleSubmit((fields) => make(fields))(event)}>
        <Stack gap="md">
          <Text size="sm">{tr("admin.invitations.text")}</Text>
          <Controller
            control={control}
            name="plan"
            render={({ field: { name, value, onChange } }) => (
              <NativeSelect
                label={tr("admin.plans.plan")}
                data-autofocus
                name={name}
                value={value}
                data={PLAN_CODES.map((code) => ({ value: code, label: tr(`plans.${code}.name`) }))}
                onChange={onChange}
              />
            )}
          />
          {isCompanyPlan(plan) && <Text size="sm">{tr("admin.invitations.companyText")}</Text>}
          <Controller
            control={control}
            name="duration"
            render={({ field: { value, onChange } }) => (
              <DurationField label={tr("admin.invitations.duration")} value={value} onChange={onChange} />
            )}
          />
          <Controller
            control={control}
            name="maxUses"
            render={({ field: { value, onChange } }) => (
              <NumberInput
                label={tr("admin.invitations.maxUses")}
                min={1}
                max={USES_MAX}
                clampBehavior="strict"
                allowDecimal={false}
                value={value}
                onChange={(count) => onChange(Number(count))}
              />
            )}
          />
          <Controller
            control={control}
            name="openFor"
            render={({ field: { value, onChange } }) => (
              <DurationField label={tr("admin.invitations.openFor")} value={value} onChange={onChange} />
            )}
          />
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
