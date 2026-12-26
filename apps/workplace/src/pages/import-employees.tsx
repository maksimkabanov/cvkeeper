import { CompanyGate } from "../features/company/company-gate";
import { ImportEmployees } from "../features/company/import/import-employees";
import { useCompany } from "../features/company/use-company";

/** The import of employees from a CSV file, for its managers. For the others it acts as an unknown address. */
export function ImportEmployeesPage() {
  const { manages } = useCompany();
  return (
    <CompanyGate allowed={manages} otherwise="/profiles">
      <ImportEmployees />
    </CompanyGate>
  );
}
