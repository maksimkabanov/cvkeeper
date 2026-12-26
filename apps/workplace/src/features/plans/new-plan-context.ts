import { createContext, useContext } from "react";

export type NewPlanContextValue = {
  /** Asks for new plans and tells about one, as after an invitation. `false` when there is nothing to show now. */
  showNewPlan: () => Promise<boolean>;
};

export const NewPlanContext = createContext<NewPlanContextValue | undefined>(undefined);

export function useNewPlan(): NewPlanContextValue {
  const context = useContext(NewPlanContext);
  if (!context) throw new Error("useNewPlan needs a NewPlanProvider");
  return context;
}
