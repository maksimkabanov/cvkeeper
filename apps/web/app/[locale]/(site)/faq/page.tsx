import { FaqPage } from "../../../../components/pages/faq-page";
import { defaultLocale, isLocale } from "@repo/i18n";

type Props = {
  params: Promise<{ locale: string }>;
};

export default async function Page({ params }: Props) {
  const { locale } = await params;
  const validLocale = isLocale(locale) ? locale : defaultLocale;

  return <FaqPage locale={validLocale} />;
}
