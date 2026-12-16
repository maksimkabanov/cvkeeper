import {
  LegalPage,
  legalMetadata,
} from "../../../../components/pages/legal-page";

type Props = {
  params: Promise<{ locale: string }>;
};

export const generateMetadata = ({ params }: Props) =>
  legalMetadata("privacy", params);

export default function PrivacyPage({ params }: Props) {
  return <LegalPage document="privacy" params={params} />;
}
