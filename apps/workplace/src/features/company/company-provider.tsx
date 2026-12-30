import { useCallback, useMemo, type ReactNode } from "react";
import { keepPreviousData, queryOptions, useQuery, useQueryClient } from "@tanstack/react-query";
import { CompanyResumesService, CompanyService } from "@repo/api-client";
import { useAuth } from "../../components/auth-guard";
import { fetchAnew, putQueryData } from "../queries/query-changes";
import {
  accessOf,
  CompanyContext,
  type Checking,
  type Company,
  type CompanyStatus,
  type NamedBrand,
} from "./use-company";

const statusQuery = queryOptions({
  queryKey: ["company", "status"],
  queryFn: (): Promise<CompanyStatus> => CompanyService.companiesControllerStatus(),
});

/** Anew for another name of the company, as a resume without a logo shows it. A query has no undefined: null is no brand. */
const brandQuery = (company: CompanyStatus["company"]) =>
  queryOptions({
    queryKey: ["company", "brand", company?.id, company?.name],
    queryFn: async () => (await CompanyResumesService.anonymousResumesControllerNamedBrand()).brand ?? null,
  });

/** Asks whether the user has a company. */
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
      namedBrand,
      latestNamedBrand,
      reloadNamedBrand,
    }),
    [status, checking, setCompany, reload, manages, mayEdit, onlyReads, namedBrand, latestNamedBrand, reloadNamedBrand],
  );
  return <CompanyContext.Provider value={value}>{children}</CompanyContext.Provider>;
}
