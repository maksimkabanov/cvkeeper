import { CompanyGate } from "../features/company/company-gate";
import { EmployeesFromProfiles } from "../features/company/from-profiles/employees-from-profiles";
import { useCompany } from "../features/company/use-company";

/** Employees made of profiles that have none, for managers of a company. For the others it acts as an unknown address. */
export function EmployeesFromProfilesPage() {
  const { manages } = useCompany();
  return (
    <CompanyGate allowed={manages} otherwise="/profiles">
      <EmployeesFromProfiles />
    </CompanyGate>
  );
}
