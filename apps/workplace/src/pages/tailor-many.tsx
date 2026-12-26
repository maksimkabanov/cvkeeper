import { CompanyGate } from "../features/company/company-gate";
import { TailorMany } from "../features/company/tailoring/tailor-many";
import { useCompany } from "../features/company/use-company";

/** One vacancy for many profiles of a company, for its managers. For the others it acts as an unknown address. */
export function TailorManyPage() {
  const { manages } = useCompany();
  return (
    <CompanyGate allowed={manages} otherwise="/profiles">
      <TailorMany />
    </CompanyGate>
  );
}
