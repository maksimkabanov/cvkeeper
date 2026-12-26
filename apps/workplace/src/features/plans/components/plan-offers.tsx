import { useCallback, useEffect, useState } from "react";
import { Alert, Anchor, Button, Card, Center, List, Loader, SimpleGrid, Stack, Text, Title } from "@mantine/core";
import { Check } from "lucide-react";
import { AuthService, PlanService } from "@repo/api-client";
import { useProfileT } from "../../profile-data/i18n";
import { hasPlan, offerView, type HeldPlan } from "../model/held-plan";
import { planFeatures, priceText, type Offers, type PlanCode, type PlanSource } from "../model/offer";

/** How long to wait for an answer before offering another try; a late answer is still shown. */
const PATIENCE_MS = 10_000;

/** The paid plans for the account, or for its company, none on sale yet: one may only ask to be told when one is. */
export function PlanOffers({
  source,
  reason,
  onAsked,
}: {
  source: PlanSource;
  reason?: string;
  onAsked: () => void;
}) {
  const { tr, locale } = useProfileT();
  const [plans, setPlans] = useState<Offers>();
  const [held, setHeld] = useState<Pick<HeldPlan, "plan" | "company">>();
  const [failed, setFailed] = useState(false);
  const [sending, setSending] = useState<PlanCode>();
  const [sendFailed, setSendFailed] = useState(false);

  const load = useCallback(() => {
    const fail = () => setFailed(true);
    setFailed(false);
    // The first answer stays: that of a slow earlier try must not undo a request for a plan
    AuthService.authControllerPlanOffers().then((offers) => setPlans((known) => known ?? offers), fail);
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
      setPlans(await AuthService.authControllerRequestPlan({ plan, source }));
      onAsked();
    } catch {
      setSendFailed(true);
    } finally {
      setSending(undefined);
    }
  };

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
        <SimpleGrid cols={{ base: 1, sm: held.company ? 3 : 2 }} spacing="md">
          {(held.company ? plans.companyPlans : plans.plans).map(({ plan, priceCents, requested }) => (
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
