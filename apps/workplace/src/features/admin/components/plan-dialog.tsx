import { Alert, Button, Checkbox, Group, NativeSelect, Stack, Text } from "@mantine/core";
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

type GivenPlan = Awaited<ReturnType<typeof AdminService.adminControllerGivePlan>>[number];
type PlanCode = GivenPlan["plan"];
type Fields = { plan: PlanCode; duration: Duration; endless: boolean };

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
  const { register, handleSubmit, control } = useForm<Fields>({
    defaultValues: {
      plan: wanted && codes.includes(wanted) ? wanted : (held ?? codes[0]!),
      duration: { count: 1, unit: "MONTH" },
      endless: false,
    },
  });
  const [duration, endless] = useWatch({ control, name: ["duration", "endless"] });
  const email = user.email ?? "";

  /** Gives the chosen plan, or takes away the one it is given by its code. */
  const { mutate, isPending, variables, error } = useMutation({
    mutationFn: async (change: Fields | PlanCode) => {
      if (typeof change === "string") {
        await AdminService.adminControllerTakePlanAway(user.id, change);
        return othersThan(change);
      }
      const { plan, duration, endless } = change;
      const given = await AdminService.adminControllerGivePlan(user.id, { plan, ...(!endless && { duration }) });
      return [...given, ...othersThan(plan)];
    },
    onSuccess: (plans, change) => {
      const taken = typeof change === "string";
      onChanged(plans);
      notifications.show({ color: "green", message: tr(taken ? "admin.plans.taken" : "admin.plans.given", { email }) });
      onClose();
    },
  });

  return (
    <Modal opened onClose={onClose} title={tr("admin.plans.title")} closeButtonProps={{ "aria-label": tr("common.close") }}>
      <form onSubmit={(event) => void handleSubmit((fields) => mutate(fields))(event)}>
        <Stack gap="md">
          <Text size="sm" className="wrap-anywhere">{tr(company ? "admin.plans.companyText" : "admin.plans.text", { email, company: company?.name ?? "" })}</Text>
          <Controller
            control={control}
            name="plan"
            render={({ field: { name, value, onChange } }) => (
              <NativeSelect
                label={tr("admin.plans.plan")}
                data-autofocus
                name={name}
                value={value}
                data={codes.map((code) => ({ value: code, label: tr(`plans.${code}.name`) }))}
                onChange={onChange}
              />
            )}
          />
          <Controller
            control={control}
            name="duration"
            render={({ field: { value, onChange } }) => (
              <DurationField label={tr("admin.plans.duration")} value={value} onChange={onChange} disabled={endless} />
            )}
          />
          <Checkbox
            label={tr("admin.plans.endless")}
            {...register("endless")}
          />
          {error && (
            <Alert color="red">
              {tr(statusOf(error) === 409 ? "admin.plans.wrongKind" : "admin.plans.failed")}
            </Alert>
          )}
          <Group justify="space-between">
            <Group gap="xs">
              {takeable.map((code) => (
                <Button
                  key={code}
                  color="red"
                  variant="light"
                  loading={isPending && variables === code}
                  disabled={isPending}
                  onClick={() => mutate(code)}
                >
                  {/* Named when it is not the plan of the text above */}
                  {tr("admin.plans.take")}
                  {code === waiting && `: ${tr(`plans.${code}.name`)}`}
                </Button>
              ))}
            </Group>
            <Button
              type="submit"
              loading={isPending && typeof variables === "object"}
              disabled={isPending || (!endless && duration.count < 1)}
            >
              {tr("admin.plans.give")}
            </Button>
          </Group>
        </Stack>
      </form>
    </Modal>
  );
}
