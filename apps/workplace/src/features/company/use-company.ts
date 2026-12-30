import { createContext, useContext } from "react";
import type { CompanyResumesService, CompanyService, EmployeesService } from "@repo/api-client";

export type CompanyStatus = Awaited<ReturnType<typeof CompanyService.companiesControllerStatus>>;
export type Company = NonNullable<CompanyStatus["company"]>;
export type EmployeeList = Awaited<ReturnType<typeof EmployeesService.employeesControllerFindPage>>;
/** The company as it stands above a resume that names the person. */
export type NamedBrand = Awaited<
  ReturnType<typeof CompanyResumesService.anonymousResumesControllerNamedBrand>
>["brand"];
export type Employee = EmployeeList["items"][number];

/**
 * What the user may do with profiles. `ofCompany` is an account a company made for its employee, who only reads unless
 * the company gave them a role; nothing is known of it before the status.
 */
export function accessOf(ofCompany: boolean, status: CompanyStatus | undefined) {
  const mayEdit = !ofCompany || Boolean(status?.company?.role);
  return { mayEdit, onlyReads: !mayEdit && status !== undefined };
}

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
  /**
   * Whether the user may add and change profiles. An employee without the permission may not; an account a company made
   * is not let in before its role is known, everybody else at once.
   */
  mayEdit: boolean;
  /** An employee who only reads what the company shares with them; false until it is known. */
  onlyReads: boolean;
  /** The employees of the company by name, undefined until they load and for everybody who manages none. */
  employees: EmployeeList | undefined;
  employeesFailed: boolean;
  /** The employees as they are now; undefined when the api gives no answer. */
  loadEmployees: () => Promise<EmployeeList | undefined>;
  /** Changes the known employees after a change the user made. */
  changeEmployees: (change: (items: Employee[]) => Employee[]) => void;
  /** Undefined when nothing stands there, and until it is known. */
  namedBrand: NamedBrand;
  /** As it is now, for a print: a colleague may have changed it. Rejects when the api gives no answer. */
  latestNamedBrand: () => Promise<NamedBrand>;
  /** After a change the user made. */
  reloadNamedBrand: () => void;
};

export const CompanyContext = createContext<CompanyContextValue | undefined>(undefined);

/** The company of the user and its employees, loaded once for the whole app. */
export function useCompany(): CompanyContextValue {
  const context = useContext(CompanyContext);
  if (!context) throw new Error("useCompany needs a CompanyProvider");
  return context;
}
