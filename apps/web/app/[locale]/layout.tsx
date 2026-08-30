import { I18nProvider, isLocale, defaultLocale, type Locale } from "@repo/i18n";
import { resources } from "../../lib/i18n";

type Props = {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
};

export default async function LocaleLayout({ children, params }: Props) {
  const { locale: rawLocale } = await params;
  const locale: Locale = isLocale(rawLocale) ? rawLocale : defaultLocale;

  return (
    <I18nProvider initialLocale={locale} resources={resources}>
      {children}
    </I18nProvider>
  );
}
