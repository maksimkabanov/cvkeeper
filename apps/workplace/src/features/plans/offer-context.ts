import { createContext, useContext } from "react";
import type { PlanSource } from "./model/offer";

export type PlanOfferContext = {
  /** Shows the plans; `reason` tells which limit is reached and what to do. */
  offerPlans: (source: PlanSource, reason?: string) => void;
  /** Shown now: a dialog under it must not close on Escape as well. */
  offering: boolean;
};

export const OfferContext = createContext<PlanOfferContext | undefined>(undefined);

export function usePlanOffer(): PlanOfferContext {
  const context = useContext(OfferContext);
  if (!context) throw new Error("usePlanOffer needs a PlanOfferProvider");
  return context;
}
