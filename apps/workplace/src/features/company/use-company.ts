import { useCallback, useEffect, useState } from "react";
import { CompanyService } from "@repo/api-client";

export type CompanyStatus = Awaited<ReturnType<typeof CompanyService.companiesControllerStatus>>;
export type Company = NonNullable<CompanyStatus["company"]>;

/** Whether the user may work on the resumes of the company, and so make them anonymous. */
export const managesCompany = (status: CompanyStatus | undefined) =>
  status?.company?.role !== undefined;

/** The company of the user. `status` is undefined until the api answers; without an answer companies stay out of sight. */
export function useCompany() {
  const [status, setStatus] = useState<CompanyStatus>();
  const reload = useCallback(
    () => CompanyService.companiesControllerStatus().then(setStatus, () => undefined),
    [],
  );
  useEffect(() => void reload(), [reload]);
  const setCompany = useCallback((company: Company) => setStatus({ enabled: true, company }), []);
  return { status, setCompany, reload };
}
