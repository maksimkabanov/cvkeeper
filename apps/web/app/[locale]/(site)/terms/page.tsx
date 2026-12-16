import {
  LegalPage,
  legalMetadata,
} from "../../../../components/pages/legal-page";

type Props = {
  params: Promise<{ locale: string }>;
};

export const generateMetadata = ({ params }: Props) =>
  legalMetadata("terms", params);

export default function TermsPage({ params }: Props) {
  return <LegalPage document="terms" params={params} />;
}
