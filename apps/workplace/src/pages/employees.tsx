import { CompanyGate } from "../features/company/company-gate";
import { EmployeeList } from "../features/company/employee-list";
import { useCompany } from "../features/company/use-company";

/** The employees of a company, for its managers. For the others it acts as an unknown address. */
export function EmployeesPage() {
  const { manages } = useCompany();
  return (
    <CompanyGate allowed={manages} otherwise="/profiles">
      <EmployeeList />
    </CompanyGate>
  );
}
