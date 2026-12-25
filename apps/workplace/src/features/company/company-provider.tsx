import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { CompanyService, EmployeesService } from "@repo/api-client";
import { useAuth } from "../../components/auth-guard";
import { byName } from "./employees";
import {
  accessOf,
  CompanyContext,
  type Checking,
  type Company,
  type CompanyContextValue,
  type CompanyStatus,
  type EmployeeList,
} from "./use-company";

/** Asks whether the user has a company, and for its employees when they manage it. */
export function CompanyProvider({ children }: { children: ReactNode }) {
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

  const manages = status?.enabled === true && Boolean(status.company?.role);
  const { ofCompany } = useAuth();
  const { mayEdit, onlyReads } = accessOf(ofCompany, status);
  const [employees, setEmployees] = useState<EmployeeList>();
  const [employeesFailed, setEmployeesFailed] = useState(false);
  const latestList = useRef(0);

  const loadEmployees = useCallback(async () => {
    const request = ++latestList.current;
    setEmployeesFailed(false);
    try {
      const list = await EmployeesService.employeesControllerList();
      if (request === latestList.current) setEmployees(list);
      return list;
    } catch {
      if (request === latestList.current) setEmployeesFailed(true);
      return undefined;
    }
  }, []);
  useEffect(() => {
    if (manages) void loadEmployees();
  }, [manages, loadEmployees]);

  const changeEmployees = useCallback<CompanyContextValue["changeEmployees"]>((change) => {
    latestList.current++;
    setEmployees((list) => list && { ...list, items: change(list.items).sort(byName) });
  }, []);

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
    }),
    [status, checking, setCompany, reload, manages, mayEdit, onlyReads, employees, employeesFailed, loadEmployees, changeEmployees],
  );
  return <CompanyContext.Provider value={value}>{children}</CompanyContext.Provider>;
}
