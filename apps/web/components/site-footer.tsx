import Link from "next/link";
import { type Locale } from "@repo/i18n";
import { getLocalizedHref } from "@repo/ui/lib/utils";
import { getTranslations } from "../lib/i18n";
import { SITE_NAME } from "../lib/site";
import { LanguageLinks } from "./language-links";
import { Logo } from "@repo/ui/components/logo";

type Column = {
  title: string;
  links: { href: string; label: string }[];
};

export function SiteFooter({ locale }: { locale: Locale }) {
  const t = getTranslations({ locale });
  const page = (path: string, label: string) => ({
    href: getLocalizedHref(path, locale),
    label,
  });

  const columns: Column[] = [
    {
      title: t("footer.product"),
      links: [
        page("tailoring", t("nav.tailoring")),
        page("templates", t("nav.templates")),
        page("business", t("nav.business")),
        page("business/features", t("business.features.nav")),
        page("about", t("nav.about")),
        page("faq", t("nav.faq")),
      ],
    },
    {
      title: t("footer.legal"),
      links: [
        page("privacy", t("footer.privacy")),
        page("terms", t("footer.terms")),
      ],
    },
  ];

  return (
    <footer className="border-t border-border">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-[1.4fr_2fr]">
        <div>
          <p className="flex items-center gap-2 text-lg font-semibold tracking-tight">
            <Logo />
            {SITE_NAME}
          </p>
          <p className="mt-3 max-w-60 text-sm text-muted-foreground">
            {t("meta.tagline")}
          </p>
        </div>
        <div className="grid grid-cols-2 gap-8 sm:grid-cols-3">
          {columns.map(({ title, links }) => (
            <nav key={title} aria-label={title}>
              <p className="text-sm font-medium">{title}</p>
              <ul className="mt-3 space-y-2.5 text-sm text-muted-foreground">
                {links.map(({ href, label }) => (
                  <li key={href}>
                    <Link
                      href={href}
                      className="transition-colors hover:text-foreground"
                    >
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
          <nav aria-label={t("footer.language")}>
            <p className="text-sm font-medium">{t("footer.language")}</p>
            <LanguageLinks
              current={locale}
              className="mt-3 space-y-2.5 text-sm text-muted-foreground"
              linkClassName="transition-colors hover:text-foreground"
            />
          </nav>
        </div>
        <p className="text-sm text-muted-foreground md:col-span-2">
          © {new Date().getFullYear()} {SITE_NAME}. {t("footer.rights")}
        </p>
      </div>
    </footer>
  );
}
