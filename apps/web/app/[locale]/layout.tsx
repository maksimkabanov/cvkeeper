import { I18nProvider, isLocale, defaultLocale, type Locale } from "@repo/i18n";

type Props = {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
};

export default async function LocaleLayout({ children, params }: Props) {
  const { locale: rawLocale } = await params;
  const locale: Locale = isLocale(rawLocale) ? rawLocale : defaultLocale;

  return <I18nProvider initialLocale={locale}>{children}</I18nProvider>;
}
