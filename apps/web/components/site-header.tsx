import Link from "next/link";
import { type Locale } from "@repo/i18n";
import { getLocalizedHref, getWorkspacePath } from "@repo/ui/lib/utils";
import { getTranslations } from "../lib/i18n";
import { SITE_NAME, signUpPath } from "../lib/site";
import { buttonClass } from "./button-link";
import { Logo } from "./logo";
import { MobileMenu } from "./mobile-menu";
import { NextLanguageSelector } from "./next-language-selector";

export function SiteHeader({ locale }: { locale: Locale }) {
  const t = getTranslations({ locale, namespace: "nav" });
  const links = (["templates", "about", "faq"] as const).map((page) => ({
    href: getLocalizedHref(page, locale),
    label: t(page),
  }));
  const signIn = { href: getWorkspacePath(locale), label: t("signIn") };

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

        <nav className="mr-auto hidden items-center gap-7 md:flex">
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

        <div className="hidden md:block">
          <NextLanguageSelector currentLocale={locale} label={t("language")} />
        </div>
        <a
          href={signIn.href}
          className="hidden px-2 text-sm font-medium transition-colors hover:text-primary md:block"
        >
          {signIn.label}
        </a>
        <a
          href={signUpPath(locale)}
          className={buttonClass("primary", "h-9 rounded-lg px-3.5 text-sm")}
        >
          {t("create")}
        </a>
        <MobileMenu label={t("menu")} links={links} signIn={signIn}>
          <NextLanguageSelector currentLocale={locale} label={t("language")} />
        </MobileMenu>
      </div>
    </header>
  );
}
