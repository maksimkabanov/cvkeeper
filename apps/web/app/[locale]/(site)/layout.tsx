import { LanguageBar } from "../../../components/language-bar";
import { SiteFooter } from "../../../components/site-footer";
import { SiteHeader } from "../../../components/site-header";
import { VisitCount } from "../../../components/visit-count";
import { getTranslations } from "../../../lib/i18n";
import { localeOf, type LocaleParams } from "../../../lib/site";

type Props = {
  children: React.ReactNode;
  params: LocaleParams;
};

export default async function SiteLayout({ children, params }: Props) {
  const locale = await localeOf(params);
  const t = getTranslations({ locale, namespace: "nav" });

  return (
    <>
      <a
        href="#content"
        className="sr-only z-60 rounded-lg bg-primary text-primary-foreground focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:px-4 focus:py-2"
      >
        {t("skip")}
      </a>
      <LanguageBar locale={locale} />
      <SiteHeader locale={locale} />
      <main id="content" className="flex-1">
        {children}
      </main>
      <SiteFooter locale={locale} />
      <VisitCount />
    </>
  );
}
