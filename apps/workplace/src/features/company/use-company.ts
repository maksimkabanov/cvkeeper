import { useCallback, useEffect, useRef, useState } from "react";
import { CompanyService } from "@repo/api-client";

export type CompanyStatus = Awaited<ReturnType<typeof CompanyService.companiesControllerStatus>>;
export type Company = NonNullable<CompanyStatus["company"]>;

/** Whether the user may work on the resumes of the company, and so make them anonymous. */
export const managesCompany = (status: CompanyStatus | undefined) =>
  status?.company?.role !== undefined;

/** How the last request for the status went. */
export type Checking = "loading" | "failed" | "done";

/**
 * The company of the user. `status` is undefined until the api answers; without an answer companies stay out of sight.
 * It may be out of date, as another tab can make a company: before what cannot be undone, `reload` and wait for "done".
 */
export function useCompany() {
  const [status, setStatus] = useState<CompanyStatus>();
  const [checking, setChecking] = useState<Checking>("loading");
  /** An answer that comes after a newer request, or after a change made here, is out of date. */
  const latest = useRef(0);

  const reload = useCallback(() => {
    const request = ++latest.current;
    setChecking("loading");
    CompanyService.companiesControllerStatus().then(
      (answer) => {
        if (request !== latest.current) return;
        setStatus(answer);
        setChecking("done");
      },
      () => {
        if (request === latest.current) setChecking("failed");
      },
    );
  }, []);
  useEffect(reload, [reload]);

  const setCompany = useCallback((company: Company) => {
    latest.current++;
    setStatus({ enabled: true, company });
    setChecking("done");
  }, []);
  return { status, checking, setCompany, reload };
}
