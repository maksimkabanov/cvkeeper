import { Button, Text } from "@mantine/core";
import { useQuery } from "@tanstack/react-query";
import { useProfileT } from "../../profile-data/i18n";
import { isBestPlan } from "../model/held-plan";
import { freeMonthOf } from "../model/offer";
import { usePlanOffer } from "../offer-context";
import { heldPlanQuery, planOffersQuery } from "../plan-queries";

/** Beside the words that the AI actions are used up (`reason`): the way to a plan with more of them, while there is one. */
export function MoreUses({ reason }: { reason: string }) {
  const { tr } = useProfileT();
  const { offerPlans } = usePlanOffer();
  const { data: held } = useQuery(heldPlanQuery);
  const { data: offers } = useQuery(planOffersQuery);

  if (!held || !offers || isBestPlan(held.plan)) return null;
  const free = held.company ? undefined : freeMonthOf(offers);
  if (free?.requested) return <Text size="sm" fw={600}>{tr("plans.requested")}</Text>;
  return (
    <Button size="xs" variant="default" onClick={() => offerPlans("AI_ACTIONS", reason)} className="pointer-coarse:h-10">
      {tr(free ? "plans.requestFree" : "plans.upgrade")}
    </Button>
  );
}
