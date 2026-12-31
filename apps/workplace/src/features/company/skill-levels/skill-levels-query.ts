import { notifications } from "@mantine/notifications";
import { queryOptions, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { EmployeeSkillsService } from "@repo/api-client";
import { useProfileT } from "../../profile-data/i18n";
import { putQueryData } from "../../queries/query-changes";
import { useCompany } from "../use-company";

export type EmployeeSkills = Awaited<ReturnType<typeof EmployeeSkillsService.employeeSkillsControllerFind>>;
export type EmployeeSkill = EmployeeSkills["skills"][number];

/** The skills of an employee; without an id those of the user, who is one. */
const levelsQuery = (employeeId: string | undefined) =>
  queryOptions({
    queryKey: ["company", "skill-levels", employeeId ?? null],
    queryFn: (): Promise<EmployeeSkills> =>
      employeeId
        ? EmployeeSkillsService.employeeSkillsControllerFind(employeeId)
        : EmployeeSkillsService.employeeSkillsControllerFindOwn(),
  });

const proposalsQuery = queryOptions({
  queryKey: ["company", "skill-proposals"],
  queryFn: () => EmployeeSkillsService.employeeSkillsControllerProposals(),
});

/** Employees whose levels wait for a manager; undefined until it is known and for who manages no company. */
export function useSkillProposals() {
  const { manages } = useCompany();
  return useQuery({ ...proposalsQuery, enabled: manages });
}

/** What changes levels: a request that answers with all of them. */
function useLevelsChange(employeeId: string | undefined) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (request: () => PromiseLike<EmployeeSkills>) => await request(),
    // One after another, so the last answer is the latest list
    scope: { id: "skill-levels" },
    onSuccess: (list) => {
      putQueryData(client, levelsQuery(employeeId).queryKey, list);
      void client.invalidateQueries({ queryKey: proposalsQuery.queryKey });
      // Whom a search finds depends on the levels
      void client.invalidateQueries({ queryKey: ["company", "people"] });
    },
  });
}

/** Sets a level without showing the others; undefined where there is no employee. */
export function useSetSkillLevel(employeeId: string | undefined) {
  const { tr } = useProfileT();
  const { mutate } = useLevelsChange(employeeId);
  if (!employeeId) return undefined;
  return (name: string, level: number | null) =>
    mutate(() => EmployeeSkillsService.employeeSkillsControllerSet(employeeId, { name, level }), {
      onError: () => notifications.show({ color: "red", message: tr("company.skillLevels.failed") }),
    });
}

/** `change` shows the list its request answers with, and rejects when the api refuses. */
export function useSkillLevels(employeeId: string | undefined) {
  // Others change it too: the one opened again must not be of an hour ago
  const { data, isError, refetch } = useQuery({ ...levelsQuery(employeeId), refetchOnMount: "always" });
  const { mutateAsync: change, isPending: changing } = useLevelsChange(employeeId);
  return { skills: data?.skills, failed: isError, reload: () => void refetch(), change, changing };
}
