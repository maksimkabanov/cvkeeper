import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { AdminService } from "@repo/api-client";

type Totals = Awaited<ReturnType<typeof AdminService.adminControllerPlanRequestsPage>>["totals"];

export const totalOf = (totals: Totals) => totals.reduce((sum, { count }) => sum + count, 0);

/** How much waits for an answer, by the section. The lists tell it with any page, so the shortest is asked for. */
const LOAD = {
  "business-requests": async () =>
    (await AdminService.adminControllerBusinessRequestsPage(1, undefined, "waiting")).waiting,
  "plan-requests": async () => totalOf((await AdminService.adminControllerPlanRequestsPage(1)).totals),
  feedback: async () => (await AdminService.adminControllerFeedbackPage(1, undefined, "open")).open,
};

export type WaitingSection = keyof typeof LOAD;
export type Waiting = Partial<Record<WaitingSection, number>>;

type Tell = (section: WaitingSection, count: number) => void;

export const WaitingContext = createContext<Tell>(() => undefined);

/**
 * The counts of the menu, loaded anew when another section opens. The open one is left out: its page tells its own
 * count, also after every answer.
 */
export function useWaiting(open: string | undefined): { waiting: Waiting; tell: Tell } {
  const [waiting, setWaiting] = useState<Waiting>({});
  const tell = useCallback<Tell>((section, count) => setWaiting((all) => ({ ...all, [section]: count })), []);

  useEffect(() => {
    let current = true;
    for (const section of Object.keys(LOAD) as WaitingSection[]) {
      if (section === open) continue;
      LOAD[section]().then(
        (count) => {
          if (current) tell(section, count);
        },
        // The menu works without a number; the page of the section says what is wrong
        () => undefined,
      );
    }
    return () => {
      current = false;
    };
  }, [open, tell]);

  return { waiting, tell };
}

/** Called by the page of a section with its own count, once it is known. */
export function useTellWaiting(section: WaitingSection, count: number | undefined) {
  const tell = useContext(WaitingContext);
  useEffect(() => {
    if (count !== undefined) tell(section, count);
  }, [tell, section, count]);
}
