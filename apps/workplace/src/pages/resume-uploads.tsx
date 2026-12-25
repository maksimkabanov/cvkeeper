import { CompanyGate } from "../features/company/company-gate";
import { Uploads } from "../features/company/uploads/uploads";
import { useCompany } from "../features/company/use-company";

/** The upload of many resumes of a company, for its managers. For the others it acts as an unknown address. */
export function ResumeUploadsPage() {
  const { manages } = useCompany();
  return (
    <CompanyGate allowed={manages} otherwise="/profiles">
      <Uploads />
    </CompanyGate>
  );
}
