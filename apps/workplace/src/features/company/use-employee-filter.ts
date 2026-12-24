import { useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import { useCompany } from "./use-company";

const PARAMETER = "employee";

/** The address of the profiles of an employee. */
export const profilesOf = (employeeId: string) => `/profiles?${new URLSearchParams({ [PARAMETER]: employeeId })}`;

/** The employee whose profiles the list shows, kept in the address. Only managers of a company have it. */
export function useEmployeeFilter() {
  const { manages, checking, employees } = useCompany();
  const [search, setSearch] = useSearchParams();
  const asked = search.get(PARAMETER) ?? undefined;
  const employee = employees?.items.find(({ id }) => id === asked);
  // One who is not among the employees was deleted: the whole list is shown then
  const employeeId = manages && (employees === undefined || employee) ? asked : undefined;

  const choose = useCallback(
    (id: string | null) =>
      setSearch(
        (current) => {
          const next = new URLSearchParams(current);
          if (id === null) next.delete(PARAMETER);
          else next.set(PARAMETER, id);
          return next;
        },
        { replace: true },
      ),
    [setSearch],
  );

  return {
    employeeId,
    /** Known once the employees are loaded. */
    employee,
    /** The address names somebody, and it is not known yet whether the user has a company. */
    waiting: asked !== undefined && !manages && checking === "loading",
    choose,
  };
}
