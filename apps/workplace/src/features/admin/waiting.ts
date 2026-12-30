import { useEffect } from "react";
import { useQueries, useQueryClient } from "@tanstack/react-query";
import { AdminService } from "@repo/api-client";
import { putQueryData } from "../queries/query-changes";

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
const SECTIONS = Object.keys(LOAD) as WaitingSection[];
const KEY = ["admin", "waiting"];

/**
 * The counts of the menu, loaded anew when another section opens. The open one is left out: its page tells its own
 * count, also after every answer. The menu works without a number; the page of the section says what is wrong.
 */
export function useWaiting(open: string | undefined): Partial<Record<WaitingSection, number>> {
  const client = useQueryClient();
  useEffect(() => void client.invalidateQueries({ queryKey: KEY }), [client, open]);
  return useQueries({
    queries: SECTIONS.map((section) => ({
      queryKey: [...KEY, section],
      queryFn: () => LOAD[section](),
      enabled: section !== open,
    })),
    combine: (counts) => Object.fromEntries(counts.map(({ data }, index) => [SECTIONS[index], data])),
  });
}

/** Called by the page of a section with its own count, once it is known. */
export function useTellWaiting(section: WaitingSection, count: number | undefined) {
  const client = useQueryClient();
  useEffect(() => {
    if (count !== undefined) putQueryData(client, [...KEY, section], count);
  }, [client, section, count]);
}
