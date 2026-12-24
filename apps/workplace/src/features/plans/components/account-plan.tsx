import { useCallback, useEffect, useState } from "react";
import { Alert, Button, Group, Loader, Stack, Table, Text, Title } from "@mantine/core";
import { PlanService } from "@repo/api-client";
import { useProfileT } from "../../profile-data/i18n";
import { limitLines, type HeldPlan } from "../model/held-plan";
import { usePlanOffer } from "../offer-context";

/**
 * The plan of the user on the account page: its end, what is left of the limits, and the way to the others. A company has
 * limits of its own, which no plan of a person raises.
 */
export function AccountPlan() {
  const { tr, locale } = useProfileT();
  const { offerPlans } = usePlanOffer();
  const [held, setHeld] = useState<HeldPlan>();
  const [failed, setFailed] = useState(false);

  const load = useCallback(() => {
    setFailed(false);
    PlanService.planControllerPlan().then(setHeld, () => setFailed(true));
  }, []);
  useEffect(load, [load]);

  const nameOf = ({ plan, endsAt }: Pick<HeldPlan, "plan" | "endsAt">) => {
    const name = tr(`plans.${plan}.name`);
    if (!endsAt) return name;
    const date = new Intl.DateTimeFormat(locale, { dateStyle: "long" }).format(new Date(endsAt));
    return tr("plans.until", { plan: name, date });
  };

  return (
    <Stack gap="sm">
      <Title order={2} size="h4">{tr(held?.company ? "company.limits" : "plans.yours")}</Title>
      {failed ? (
        <Alert color="red" title={tr("plans.loadFailed")}>
          <Button size="xs" variant="light" color="red" onClick={load}>
            {tr("lists.retry")}
          </Button>
        </Alert>
      ) : !held ? (
        <Loader size="sm" />
      ) : (
        <>
          {held.company ? (
            <Text size="sm">{tr("company.sharedLimits")}</Text>
          ) : (
            <Text fw={600}>{nameOf(held)}</Text>
          )}
          {held.endsAt && (
            <Text size="sm">
              {held.next ? tr("plans.next", { plan: nameOf(held.next) }) : tr("plans.afterEnd")}
            </Text>
          )}
          <Table withRowBorders={false} verticalSpacing={4} horizontalSpacing={0}>
            <Table.Tbody>
              {limitLines(held).map(({ metric, key, values }) => (
                <Table.Tr key={metric}>
                  <Table.Th scope="row" fw={400} pr="md">{tr(`plans.limits.${metric}`)}</Table.Th>
                  <Table.Td ta="right">{tr(`plans.limits.${key}`, values)}</Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        </>
      )}
      {held && !held.company && held.plan !== "AI" && (
        <>
          <Text size="sm">{tr("plans.account")}</Text>
          <Group>
            <Button variant="default" onClick={() => offerPlans("ACCOUNT")}>
              {tr("plans.open")}
            </Button>
          </Group>
        </>
      )}
    </Stack>
  );
}
