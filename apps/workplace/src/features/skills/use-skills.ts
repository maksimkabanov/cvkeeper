import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { skillsChange, skillsQuery } from "./skills-query";

/** The skills of the user. `change` shows the list its request answers with, and rejects when the api refuses. */
export function useSkills() {
  const { data: list, isError: failed, refetch } = useQuery(skillsQuery);
  const { mutateAsync: change } = useMutation(skillsChange(useQueryClient()));
  return { list, failed, reload: () => void refetch(), change };
}
