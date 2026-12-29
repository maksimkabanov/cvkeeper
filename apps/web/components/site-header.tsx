import Link from "next/link";
import { type Locale } from "@repo/i18n";
import { getLocalizedHref } from "@repo/ui/lib/utils";
import { getTranslations } from "../lib/i18n";
import { SITE_NAME, signInPath } from "../lib/site";
import { buttonClass } from "./button-link";
import { LanguageMenu } from "./language-menu";
import { Logo } from "@repo/ui/components/logo";
import { MobileMenu } from "./mobile-menu";

export function SiteHeader({ locale }: { locale: Locale }) {
  const t = getTranslations({ locale, namespace: "nav" });
  const links = (
    ["tailoring", "templates", "business", "about", "faq"] as const
  ).map((page) => ({
    href: getLocalizedHref(page, locale),
    label: t(page),
  }));

  return (
    <header className="sticky top-0 z-50 border-b border-border/70 bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4 sm:px-6">
        <Link
          href={`/${locale}`}
          className="mr-auto flex items-center gap-2 text-lg font-semibold tracking-tight"
        >
          <Logo />
          {SITE_NAME}
        </Link>

        <nav className="mr-auto hidden items-center gap-7 lg:flex">
          {links.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              className="text-sm text-muted-foreground transition-colors hover:text-foreground"
            >
              {label}
            </Link>
          ))}
        </nav>

        <LanguageMenu current={locale} label={t("language")} />
        <a
          href={signInPath(locale)}
          className={buttonClass("outline", "h-9 rounded-lg px-3.5 text-sm")}
        >
          {t("account")}
        </a>
        <MobileMenu
          label={t("menu")}
          links={links}
          locale={locale}
          languageLabel={t("language")}
        />
      </div>
    </header>
  );
}
