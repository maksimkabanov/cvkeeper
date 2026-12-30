import { useCallback, useMemo, type ReactNode } from "react";
import { keepPreviousData, queryOptions, useQuery, useQueryClient } from "@tanstack/react-query";
import { CompanyResumesService, CompanyService, EmployeesService } from "@repo/api-client";
import { useAuth } from "../../components/auth-guard";
import { fetchAnew, putQueryData } from "../queries/query-changes";
import { mergePage } from "../lists/infinite-list";
import { byName } from "./employees";
import {
  accessOf,
  CompanyContext,
  type Checking,
  type Company,
  type CompanyContextValue,
  type CompanyStatus,
  type EmployeeList,
  type NamedBrand,
} from "./use-company";

const statusQuery = queryOptions({
  queryKey: ["company", "status"],
  queryFn: (): Promise<CompanyStatus> => CompanyService.companiesControllerStatus(),
});

const employeesQuery = queryOptions({
  queryKey: ["company", "employees"],
  queryFn: async ({ signal }): Promise<EmployeeList> => {
    let list = await EmployeesService.employeesControllerFindPage(100, undefined, undefined, signal);
    while (list.nextCursor) {
      const next = await EmployeesService.employeesControllerFindPage(100, list.nextCursor, undefined, signal);
      list = { ...next, items: mergePage(list.items, next.items) };
    }
    return list;
  },
});

/** Anew for another name of the company, as a resume without a logo shows it. A query has no undefined: null is no brand. */
const brandQuery = (company: CompanyStatus["company"]) =>
  queryOptions({
    queryKey: ["company", "brand", company?.id, company?.name],
    queryFn: async () => (await CompanyResumesService.anonymousResumesControllerNamedBrand()).brand ?? null,
  });

/** Asks whether the user has a company, and for its employees when they manage it. */
export function CompanyProvider({ children }: { children: ReactNode }) {
  const client = useQueryClient();
  const { data: status, isFetching, isError } = useQuery(statusQuery);
  const checking: Checking = isFetching ? "loading" : isError ? "failed" : "done";
  const reload = useCallback(() => {
    // `checking` tells that it failed
    fetchAnew(client, statusQuery).catch(() => undefined);
  }, [client]);
  const setCompany = useCallback(
    (company: Company) => putQueryData<CompanyStatus>(client, statusQuery.queryKey, { enabled: true, company }),
    [client],
  );

  const manages = status?.enabled === true && Boolean(status.company?.role);
  const { ofCompany } = useAuth();
  const { mayEdit, onlyReads } = accessOf(ofCompany, status);
  const { data: employees, isError: employeesFailed } = useQuery({ ...employeesQuery, enabled: manages });
  /** What is known of single employees, their number and the pages of dropdowns, after a change of them. */
  const forgetParts = useCallback(
    () =>
      void client.invalidateQueries({
        predicate: ({ queryKey: [area, part, ...rest] }) =>
          area === "company" && (part === "employee" || (part === "employees" && rest.length > 0)),
      }),
    [client],
  );
  const loadEmployees = useCallback(() => {
    forgetParts();
    return fetchAnew(client, employeesQuery).catch(() => undefined);
  }, [client, forgetParts]);
  const changeEmployees = useCallback<CompanyContextValue["changeEmployees"]>(
    (change) => {
      putQueryData<EmployeeList>(client, employeesQuery.queryKey, (list) =>
        list && { ...list, items: [...change(list.items)].sort(byName) },
      );
      forgetParts();
    },
    [client, forgetParts],
  );

  const { data: brand } = useQuery({
    ...brandQuery(status?.company),
    enabled: Boolean(status?.company),
    placeholderData: keepPreviousData,
  });
  const namedBrand = brand ?? undefined;
  const reloadNamedBrand = useCallback(() => void client.invalidateQueries({ queryKey: ["company", "brand"] }), [client]);
  const latestNamedBrand = useCallback(async (): Promise<NamedBrand> => {
    const { company } = status ?? (await client.fetchQuery(statusQuery));
    // Several resumes printed together ask once
    return company ? ((await client.fetchQuery(brandQuery(company))) ?? undefined) : undefined;
  }, [client, status]);

  const value = useMemo(
    () => ({
      status,
      checking,
      setCompany,
      reload,
      manages,
      mayEdit,
      onlyReads,
      employees: manages ? employees : undefined,
      employeesFailed,
      loadEmployees,
      changeEmployees,
      namedBrand,
      latestNamedBrand,
      reloadNamedBrand,
    }),
    [status, checking, setCompany, reload, manages, mayEdit, onlyReads, employees, employeesFailed, loadEmployees, changeEmployees, namedBrand, latestNamedBrand, reloadNamedBrand],
  );
  return <CompanyContext.Provider value={value}>{children}</CompanyContext.Provider>;
}
