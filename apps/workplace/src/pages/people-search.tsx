import { CompanyGate } from "../features/company/company-gate";
import { PeopleSearch } from "../features/company/people/people-search";
import { useCompany } from "../features/company/use-company";

/** The search of people of a company, for its managers. For the others it acts as an unknown address. */
export function PeopleSearchPage() {
  const { manages } = useCompany();
  return (
    <CompanyGate allowed={manages} otherwise="/profiles">
      <PeopleSearch />
    </CompanyGate>
  );
}
