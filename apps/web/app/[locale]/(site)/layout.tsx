import { SiteHeader } from "@repo/ui/components/site-header";
import { SiteFooter } from "@repo/ui/components/site-footer";
import { defaultLocale, isLocale } from "@repo/i18n";

type Props = {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
};

export default async function SiteLayout({ children, params }: Props) {
  const { locale } = await params;
  const validLocale = isLocale(locale) ? locale : defaultLocale;

  return (
    <>
      <SiteHeader locale={validLocale} />
      <main className="flex-1">{children}</main>
      <SiteFooter locale={validLocale} />
    </>
  );
}
