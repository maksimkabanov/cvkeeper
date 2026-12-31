import { type QueryClient, queryOptions } from "@tanstack/react-query";
import { ProfileDataService } from "@repo/api-client";

/** `title`, or with a number when a profile of this employee has it already, or one of nobody: only the api knows them all. */
export const freeTitleQuery = (title: string, employeeId: string | null) =>
  queryOptions({
    queryKey: ["free-title", title, employeeId],
    queryFn: async ({ signal }) =>
      (await ProfileDataService.profileDataControllerFreeTitle(title, employeeId ?? undefined, signal)).title,
  });

/** The same at once; without an answer the title itself, as two may be the same. */
export const freeTitle = (client: QueryClient, title: string, employeeId: string | null) =>
  client.fetchQuery(freeTitleQuery(title, employeeId)).catch(() => title);
