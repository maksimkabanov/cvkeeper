import { useCallback, useEffect, useState } from "react";
import { Alert, Button, Group, List, Loader, Stack, Table, Text, Title } from "@mantine/core";
import { AuthService, PlanService } from "@repo/api-client";
import { useProfileT } from "../../profile-data/i18n";
import { limitLines, openRequests, type HeldPlan } from "../model/held-plan";
import type { Offers } from "../model/offer";
import { usePlanOffer } from "../offer-context";

/** Nothing is above these. */
const BEST: readonly HeldPlan["plan"][] = ["AI", "COMPANY_300"];

/**
 * The plan of the user, or of their company, on the account page: its end, what is left of the limits, and the way to the
 * others with what was asked for already, except for an employee who only reads.
 */
export function AccountPlan({ onlyReads = false }: { onlyReads?: boolean }) {
  const { tr, locale } = useProfileT();
  const { offerPlans, asked } = usePlanOffer();
  const [held, setHeld] = useState<HeldPlan>();
  const [failed, setFailed] = useState(false);
  const [offers, setOffers] = useState<Offers>();

  const load = useCallback(() => {
    setFailed(false);
    PlanService.planControllerPlan().then(setHeld, () => setFailed(true));
  }, []);
  useEffect(load, [load]);
  useEffect(() => {
    if (onlyReads) return;
    let current = true;
    // Without it the page still works; it only does not name the requests
    AuthService.authControllerPlanOffers().then(
      (answer) => current && setOffers(answer),
      () => undefined,
    );
    return () => {
      current = false;
    };
  }, [onlyReads, asked]);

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
        <Alert color="red" title={tr("plans.loadFailed")}>
          <Button size="xs" variant="light" color="red" onClick={load}>
            {tr("lists.retry")}
          </Button>
        </Alert>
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
      {held && !onlyReads && !BEST.includes(held.plan) && (
        <>
          <Text size="sm">{tr(held.company ? "plans.companyAccount" : "plans.account")}</Text>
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
