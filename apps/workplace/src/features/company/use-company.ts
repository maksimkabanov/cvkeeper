import { createContext, useContext } from "react";
import type { CompanyService, EmployeesService } from "@repo/api-client";

export type CompanyStatus = Awaited<ReturnType<typeof CompanyService.companiesControllerStatus>>;
export type Company = NonNullable<CompanyStatus["company"]>;
export type EmployeeList = Awaited<ReturnType<typeof EmployeesService.employeesControllerList>>;
export type Employee = EmployeeList["items"][number];

/** How the last request for the status went. */
export type Checking = "loading" | "failed" | "done";

export type CompanyContextValue = {
  /**
   * The company of the user, undefined until the api answers; without an answer companies stay out of sight. It may be
   * out of date, as another tab can make a company: before what cannot be undone, `reload` and wait for "done".
   */
  status: CompanyStatus | undefined;
  checking: Checking;
  setCompany: (company: Company) => void;
  reload: () => void;
  /** Whether the user works on the employees and resumes of a company; false until it is known. */
  manages: boolean;
  /** The employees of the company by name, undefined until they load and for everybody who manages none. */
  employees: EmployeeList | undefined;
  employeesFailed: boolean;
  /** The employees as they are now; undefined when the api gives no answer. */
  loadEmployees: () => Promise<EmployeeList | undefined>;
  /** Changes the known employees after a change the user made. */
  changeEmployees: (change: (items: Employee[]) => Employee[]) => void;
};

export const CompanyContext = createContext<CompanyContextValue | undefined>(undefined);

/** The company of the user and its employees, loaded once for the whole app. */
export function useCompany(): CompanyContextValue {
  const context = useContext(CompanyContext);
  if (!context) throw new Error("useCompany needs a CompanyProvider");
  return context;
}
