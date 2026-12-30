import { useCallback } from "react";
import { queryOptions, useQuery, useQueryClient } from "@tanstack/react-query";
import { EmployeesService } from "@repo/api-client";
import { statusOf } from "../profile-data/api";
import { useCompany, type Employee } from "./use-company";

/** One employee of the company; null for one who is not there, such as a deleted one. */
export const employeeQuery = (id: string) =>
  queryOptions({
    queryKey: ["company", "employee", id],
    queryFn: async ({ signal }): Promise<Employee | null> => {
      try {
        return await EmployeesService.employeesControllerFindOne(id, signal);
      } catch (error) {
        if (statusOf(error) === 404) return null;
        throw error;
      }
    },
  });

/** How many employees the company has, with each status, and may have. */
const countQuery = queryOptions({
  queryKey: ["company", "employees", "count"],
  queryFn: async ({ signal }) => {
    const { total, limit, statuses } = await EmployeesService.employeesControllerFindPage(1, undefined, undefined, undefined, signal);
    return { total, limit, statuses };
  },
});

/** The employee with this id: undefined until they are known and for who manages no company, null when not there. */
export function useEmployee(id: string | null | undefined): Employee | null | undefined {
  const { manages } = useCompany();
  const { data } = useQuery({ ...employeeQuery(id ?? ""), enabled: manages && Boolean(id) });
  return data;
}

/** The numbers of employees; for pages of who manages the company. */
export const useEmployeeCounts = () => useQuery(countQuery);

/** Whether there is somebody to choose; undefined until it is known, false for who manages no company. */
export function useHasEmployees(): boolean | undefined {
  const { manages } = useCompany();
  const { data } = useQuery({ ...countQuery, enabled: manages });
  return manages ? data && data.total > 0 : false;
}

/** To call after a change of employees: whatever shows them asks again. Resolves when what is on the screen has come. */
export function useEmployeesChanged(): () => Promise<void> {
  const client = useQueryClient();
  return useCallback(
    () =>
      client.invalidateQueries({
        predicate: ({ queryKey: [area, part] }) => area === "company" && (part === "employee" || part === "employees"),
      }),
    [client],
  );
}
