import { queryOptions } from "@tanstack/react-query";
import { AuthService, PlanService } from "@repo/api-client";
import type { HeldPlan } from "./model/held-plan";
import type { Offers } from "./model/offer";

/** The plan of the user, or of their company, with what is left of its limits. */
export const heldPlanQuery = queryOptions({
  queryKey: ["plan", "held"],
  queryFn: (): Promise<HeldPlan> => PlanService.planControllerPlan(),
});

/** The paid plans, and which of them the user asked for. */
export const planOffersQuery = queryOptions({
  queryKey: ["plan", "offers"],
  queryFn: (): Promise<Offers> => AuthService.authControllerPlanOffers(),
});
