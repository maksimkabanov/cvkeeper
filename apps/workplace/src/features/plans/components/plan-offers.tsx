import { useEffect, useState } from "react";
import { Alert, Anchor, Button, Card, List, SimpleGrid, Stack, Text, Title } from "@mantine/core";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check } from "lucide-react";
import { AuthService } from "@repo/api-client";
import { LoadFailed } from "../../../components/load-failed";
import { PageLoader } from "../../../components/page-loader";
import { useProfileT } from "../../profile-data/i18n";
import { hasPlan, offerView } from "../model/held-plan";
import { freeMonthOf, planFeatures, priceText, type PlanCode, type PlanSource } from "../model/offer";
import { fetchAnew, putQueryData } from "../../queries/query-changes";
import { heldPlanQuery, planOffersQuery } from "../plan-queries";

/** How long to wait for an answer before offering another try; a late answer is still shown until then. */
const PATIENCE_MS = 10_000;

/** The paid plans for the account, or for its company, none on sale yet: one may only ask for a month of one of them for free, and to be told when they are. */
export function PlanOffers({
  source,
  reason,
}: {
  source: PlanSource;
  reason?: string;
}) {
  const { tr, locale } = useProfileT();
  const client = useQueryClient();
  const { data: plans, isError: plansFailed } = useQuery(planOffersQuery);
  const { data: held, isError: heldFailed } = useQuery(heldPlanQuery);
  const [late, setLate] = useState(false);

  const retry = () => {
    setLate(false);
    // Not the same requests: they may hang
    if (!plans) fetchAnew(client, planOffersQuery).catch(() => undefined);
    if (!held) fetchAnew(client, heldPlanQuery).catch(() => undefined);
  };

  const view = offerView({ held, plans, failed: late || plansFailed || heldFailed });
  useEffect(() => {
    if (view !== "loading") return;
    const timer = setTimeout(() => setLate(true), PATIENCE_MS);
    return () => clearTimeout(timer);
  }, [view]);

  const { mutate: ask, isPending, variables, isError: sendFailed } = useMutation({
    mutationFn: (plan: PlanCode) => AuthService.authControllerRequestPlan({ plan, source }),
    onSuccess: (offers) => putQueryData(client, planOffersQuery.queryKey, offers),
  });
  const sending = isPending ? variables : undefined;
  const free = plans && !held?.company ? freeMonthOf(plans) : undefined;

  return (
    <Stack gap="md">
      {reason && <Alert color="yellow">{reason}</Alert>}
      {view === "plans" && <Text size="sm">{tr(free && !free.requested ? "plans.freeIntro" : "plans.intro")}</Text>}
      {view === "failed" ? (
        <LoadFailed title={tr("plans.loadFailed")} onRetry={retry} />
      ) : !plans || !held ? (
        <PageLoader />
      ) : (
        <SimpleGrid cols={{ base: 1, sm: held.company ? 3 : 2 }} spacing="md">
          {(held.company ? plans.companyPlans : plans.plans).map(({ plan, priceCents, requested, freeMonth }) => (
            <Card key={plan} withBorder radius="lg" padding="md">
              <Stack gap="sm" h="100%">
                <div>
                  <Title order={3} size="h4">{tr(`plans.${plan}.name`)}</Title>
                  <Text fw={600} mt={4}>
                    {tr("plans.price", { price: priceText(priceCents, locale) })}
                  </Text>
                  <Text size="xs" c="dimmed">
                    {tr(held.company ? "plans.withoutVat" : "plans.vat")}
                  </Text>
                  {freeMonth && (
                    <Text size="sm" fw={600} c="green.8" mt={4}>
                      {tr("plans.freeMonth")}
                    </Text>
                  )}
                </div>
                <List size="sm" spacing={6} icon={<Check size={14} aria-hidden />}>
                  {planFeatures(plan, locale).map(({ key, values }) => (
                    <List.Item key={key}>{tr(key, values)}</List.Item>
                  ))}
                </List>
                {hasPlan(held.plan, plan) ? (
                  <Text size="sm" fw={600} c="green.8" mt="auto">
                    {tr(held.plan === plan ? "plans.yours" : "plans.included")}
                  </Text>
                ) : requested ? (
                  <Text size="sm" fw={600} c="green.8" mt="auto" role="status">
                    {tr("plans.requested")}
                  </Text>
                ) : (
                  <Button
                    mt="auto"
                    loading={sending === plan}
                    disabled={sending !== undefined && sending !== plan}
                    onClick={() => ask(plan)}
                  >
                    {tr(freeMonth ? "plans.requestFree" : "plans.request")}
                  </Button>
                )}
              </Stack>
            </Card>
          ))}
        </SimpleGrid>
      )}
      {sendFailed && <Alert color="red">{tr("plans.requestFailed")}</Alert>}
      {view === "plans" && held?.company && <Text size="sm">{tr("plans.companyMore")}</Text>}
      {view === "plans" && (
        <Text size="xs" c="dimmed">
          {tr("plans.note")}{" "}
          <Anchor href={`/${locale}/privacy`} target="_blank" size="xs" underline="always">
            {tr("profiles.pdf.privacyLink")}
          </Anchor>
        </Text>
      )}
    </Stack>
  );
}
