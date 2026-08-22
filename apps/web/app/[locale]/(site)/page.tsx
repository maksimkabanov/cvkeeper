import { HomePage } from "../../../components/pages/home-page";
import { defaultLocale, isLocale } from "@repo/i18n";

type Props = {
  params: Promise<{ locale: string }>;
};

export default async function Page({ params }: Props) {
  const { locale } = await params;
  const validLocale = isLocale(locale) ? locale : defaultLocale;
  return <HomePage locale={validLocale} />;
}
