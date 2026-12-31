import { CompanyGate } from "../features/company/company-gate";
import { ComparePeople } from "../features/company/comparison/compare-people";
import { useCompany } from "../features/company/use-company";

/** The table that compares employees, for managers of a company. For the others it acts as an unknown address. */
export function ComparePeoplePage() {
  const { manages } = useCompany();
  return (
    <CompanyGate allowed={manages} otherwise="/profiles">
      <ComparePeople />
    </CompanyGate>
  );
}
