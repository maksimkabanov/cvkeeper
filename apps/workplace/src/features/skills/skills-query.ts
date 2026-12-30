import { mutationOptions, type QueryClient, queryOptions } from "@tanstack/react-query";
import { SkillsService } from "@repo/api-client";
import type { SkillList } from "./model";

/** The skills of the user. */
export const skillsQuery = queryOptions({
  queryKey: ["skills"],
  queryFn: (): Promise<SkillList> => SkillsService.skillsControllerFind(),
});

/** A change of the skills: a request that answers with the whole list. */
export const skillsChange = (client: QueryClient) =>
  mutationOptions({
    mutationFn: async (request: () => PromiseLike<SkillList>) => await request(),
    // One after another, so the last answer is the latest list
    scope: { id: "skills" },
    onSuccess: async (list) => {
      // A list asked for before the change would come without it
      await client.cancelQueries({ queryKey: skillsQuery.queryKey });
      client.setQueryData(skillsQuery.queryKey, list);
    },
  });
