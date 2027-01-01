import { useQuery } from "@tanstack/react-query";
import { Button, Group, List, Loader, Stack, Table, Text, Title } from "@mantine/core";
import { LoadFailed } from "../../../components/load-failed";
import { useProfileT } from "../../profile-data/i18n";
import { isBestPlan, limitLines, openRequests, type HeldPlan } from "../model/held-plan";
import { freeMonthOf } from "../model/offer";
import { usePlanOffer } from "../offer-context";
import { heldPlanQuery, planOffersQuery } from "../plan-queries";

/**
 * The plan of the user, or of their company, on the account page: its end, what is left of the limits, and the way to the
 * others with what was asked for already, except for an employee who only reads.
 */
export function AccountPlan({ onlyReads = false }: { onlyReads?: boolean }) {
  const { tr, locale } = useProfileT();
  const { offerPlans } = usePlanOffer();
  const { data: held, isError: failed, refetch } = useQuery(heldPlanQuery);
  // Without it the page still works; it only does not name the requests
  const { data: offers } = useQuery({ ...planOffersQuery, enabled: !onlyReads });

  const free = offers && freeMonthOf(offers);
  const requests = held && offers ? openRequests(held, offers) : [];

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
        <LoadFailed title={tr("plans.loadFailed")} onRetry={() => void refetch()} />
      ) : !held ? (
        <Loader size="sm" />
      ) : (
        <>
          <Text fw={600}>{nameOf(held)}</Text>
          {held.company && <Text size="sm">{tr("company.sharedLimits")}</Text>}
          {held.endsAt && (
            <Text size="sm">
              {held.next ? tr("plans.next", { plan: nameOf(held.next) }) : tr("plans.afterEnd")}
            </Text>
          )}
          <Table withRowBorders={false} verticalSpacing={4} horizontalSpacing={0}>
            <Table.Tbody>
              {limitLines(held).map(({ metric, key, values }) => (
                <Table.Tr key={metric}>
                  <Table.Th scope="row" fw={400} pr="md">
                    {tr(`plans.limits.${metric}`)}
                    {metric === "prints" && (
                      <Text size="xs" c="dimmed">
                        {tr("resumeEditor.pdfAgainFree")}
                      </Text>
                    )}
                  </Table.Th>
                  <Table.Td ta="right">{tr(`plans.limits.${key}`, values)}</Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        </>
      )}
      {held && !onlyReads && !isBestPlan(held.plan) && (
        <>
          <Text size="sm">{tr(held.company ? "plans.companyAccount" : free && !free.requested ? "plans.freeAccount" : "plans.account")}</Text>
          {requests.length > 0 && (
            <div>
              <Text size="sm" fw={600}>{tr("plans.requests")}</Text>
              <List size="sm">
                {requests.map(({ plan, requestedAt }) => (
                  <List.Item key={plan}>
                    {tr("plans.requestOf", {
                      plan: tr(`plans.${plan}.name`),
                      date: new Intl.DateTimeFormat(locale, { dateStyle: "long" }).format(new Date(requestedAt)),
                    })}
                  </List.Item>
                ))}
              </List>
            </div>
          )}
          <Group>
            <Button variant="default" onClick={() => offerPlans("ACCOUNT")}>
              {tr("plans.upgrade")}
            </Button>
          </Group>
        </>
      )}
    </Stack>
  );
}
