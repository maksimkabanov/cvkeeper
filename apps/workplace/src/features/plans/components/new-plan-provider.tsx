import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { AuthService } from "@repo/api-client";
import { useAuth } from "../../../components/auth-guard";
import { newPlanToShow, type NewPlans, type ShownPlan } from "../model/new-plan";
import { fetchAnew } from "../../queries/query-changes";
import { heldPlanQuery } from "../plan-queries";
import { NewPlanContext } from "../new-plan-context";
import { NewPlanWindow } from "./new-plan-window";

/** Tells the person once about a plan they were given: when the app opens, or as soon as they accept an invitation. */
export function NewPlanProvider({ children }: { children: ReactNode }) {
  const { newPlans } = useAuth();
  const client = useQueryClient();
  const [opened, setOpened] = useState(false);
  /** Stays while the window closes, so its text does not change on the way. */
  const [shown, setShown] = useState<ShownPlan>();
  /** An answer to an older question must not change the window. */
  const latest = useRef(0);

  const show = useCallback(async (plans: NewPlans | undefined) => {
    if (!plans?.length) return false;
    const request = ++latest.current;
    const plan = newPlanToShow(await fetchAnew(client, heldPlanQuery), plans);
    if (!plan || request !== latest.current) return false;
    setShown(plan);
    setOpened(true);
    return true;
  }, [client]);

  useEffect(() => {
    // Without an answer the window waits for the next time the app opens
    show(newPlans).catch(() => undefined);
  }, [show, newPlans]);

  const showNewPlan = useCallback(async () => {
    try {
      return await show((await AuthService.authControllerMe()).newPlans);
    } catch {
      return false;
    }
  }, [show]);
  const context = useMemo(() => ({ showNewPlan }), [showNewPlan]);

  const close = () => {
    setOpened(false);
    // If it is not kept, the window opens once more another time
    if (shown) AuthService.authControllerSeenPlan({ plan: shown.plan, endsAt: shown.endsAt }).catch(() => undefined);
  };

  return (
    <NewPlanContext.Provider value={context}>
      {children}
      {shown && <NewPlanWindow plan={shown} opened={opened} onClose={close} />}
    </NewPlanContext.Provider>
  );
}
