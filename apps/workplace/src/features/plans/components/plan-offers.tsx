import { useCallback, useEffect, useState } from "react";
import { Alert, Anchor, Button, Card, Center, List, Loader, SimpleGrid, Stack, Text, Title } from "@mantine/core";
import { Check } from "lucide-react";
import { AuthService, PlanService } from "@repo/api-client";
import { useProfileT } from "../../profile-data/i18n";
import { hasPlan, offerView, type HeldPlan } from "../model/held-plan";
import { isCompanyPlan } from "../model/company-plans";
import { PLAN_FEATURES, priceText, type PlanCode, type PlanOffer, type PlanSource } from "../model/offer";

/** How long to wait for an answer before offering another try; a late answer is still shown. */
const PATIENCE_MS = 10_000;

/** The paid plans, none on sale yet: a person may only ask to be told when one is. */
export function PlanOffers({ source, reason }: { source: PlanSource; reason?: string }) {
  const { tr, locale } = useProfileT();
  const [plans, setPlans] = useState<PlanOffer[]>();
  const [held, setHeld] = useState<Pick<HeldPlan, "plan" | "company">>();
  const [failed, setFailed] = useState(false);
  const [sending, setSending] = useState<PlanCode>();
  const [sendFailed, setSendFailed] = useState(false);

  const load = useCallback(() => {
    const fail = () => setFailed(true);
    setFailed(false);
    // The first answer stays: that of a slow earlier try must not undo a request for a plan
    AuthService.authControllerPlanOffers().then((offers) => setPlans((known) => known ?? offers.plans), fail);
    PlanService.planControllerPlan().then((plan) => setHeld((known) => known ?? plan), fail);
  }, []);
  useEffect(load, [load]);

  const view = offerView({ held, plans, failed });
  useEffect(() => {
    if (view !== "loading") return;
    const timer = setTimeout(() => setFailed(true), PATIENCE_MS);
    return () => clearTimeout(timer);
  }, [view]);

  const ask = async (plan: PlanCode) => {
    setSending(plan);
    setSendFailed(false);
    try {
      setPlans((await AuthService.authControllerRequestPlan({ plan, source })).plans);
    } catch {
      setSendFailed(true);
    } finally {
      setSending(undefined);
    }
  };

  if (view === "company") {
    return (
      <Stack gap="md">
        {reason && <Alert color="yellow">{reason}</Alert>}
        <Text size="sm">{tr("company.noPlans")}</Text>
      </Stack>
    );
  }

  return (
    <Stack gap="md">
      {reason && <Alert color="yellow">{reason}</Alert>}
      {view === "plans" && <Text size="sm">{tr("plans.intro")}</Text>}
      {view === "failed" ? (
        <Alert color="red" title={tr("plans.loadFailed")}>
          <Button size="xs" variant="light" color="red" onClick={load}>
            {tr("lists.retry")}
          </Button>
        </Alert>
      ) : !plans || !held ? (
        <Center py="xl">
          <Loader />
        </Center>
      ) : (
        <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
          {plans.map(({ plan, priceCents, requested }) => isCompanyPlan(plan) ? null : (
            <Card key={plan} withBorder radius="lg" padding="md">
              <Stack gap="sm" h="100%">
                <div>
                  <Title order={3} size="h4">{tr(`plans.${plan}.name`)}</Title>
                  <Text fw={600} mt={4}>
                    {tr("plans.price", { price: priceText(priceCents, locale) })}
                  </Text>
                  <Text size="xs" c="dimmed">
                    {tr("plans.vat")}
                  </Text>
                </div>
                <List size="sm" spacing={6} icon={<Check size={14} aria-hidden />}>
                  {PLAN_FEATURES[plan].map((feature) => (
                    <List.Item key={feature}>{tr(`plans.${plan}.features.${feature}`)}</List.Item>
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
                    onClick={() => void ask(plan)}
                  >
                    {tr("plans.request")}
                  </Button>
                )}
              </Stack>
            </Card>
          ))}
        </SimpleGrid>
      )}
      {sendFailed && <Alert color="red">{tr("plans.requestFailed")}</Alert>}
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
