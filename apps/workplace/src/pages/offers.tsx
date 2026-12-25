import { useParams } from "react-router-dom";
import { CompanyGate } from "../features/company/company-gate";
import { OfferList } from "../features/company/offers/offer-list";
import { OfferEditor } from "../features/company/offers/offer-page";
import { useCompany } from "../features/company/use-company";

/** The offers of a company to its clients, or one of them, for its managers. For the others it acts as an unknown address. */
export function OffersPage() {
  const { id } = useParams();
  const { manages } = useCompany();
  return (
    <CompanyGate allowed={manages} otherwise="/profiles">
      {id ? <OfferEditor key={id} id={id} /> : <OfferList />}
    </CompanyGate>
  );
}
