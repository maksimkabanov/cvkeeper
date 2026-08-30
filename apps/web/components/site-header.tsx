import Link from "next/link";
import { Button } from "@repo/ui/components/ui/button";
import { FileText } from "lucide-react";
import { getLocalizedHref, getWorkspacePath } from "@repo/ui/lib/utils";
import { type Locale } from "@repo/i18n";
import { getTranslations } from "../lib/i18n";
import { NextLanguageSelector } from "./next-language-selector";

type SiteHeaderProps = {
  locale: Locale;
};

export async function SiteHeader({ locale }: SiteHeaderProps) {
  const tNav = getTranslations({ locale, namespace: "nav" });
  const tMeta = getTranslations({ locale, namespace: "meta" });

  const navItems = [
    { href: "/", label: tNav("home") },
    { href: "/about", label: tNav("about") },
    { href: "/faq", label: tNav("faq") },
  ];

  return (
    <header className="sticky top-0 z-50 border-b border-border/60 bg-background/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link
          href={getLocalizedHref("/", locale)}
          className="flex items-center gap-2 font-semibold tracking-tight"
        >
          <FileText className="size-5 text-primary" />
          <span>{tMeta("siteName")}</span>
        </Link>

        <nav className="hidden items-center gap-6 md:flex">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={getLocalizedHref(item.href, locale)}
              className="text-sm transition-colors hover:text-foreground text-muted-foreground"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <NextLanguageSelector
            currentLocale={locale}
            label={tNav("language")}
          />

          <Button
            size="sm"
            nativeButton={false}
            render={<Link href={getWorkspacePath(locale, "")} />}
          >
            {tNav("workspace")}
          </Button>
        </div>
      </div>

      <nav className="flex gap-4 overflow-x-auto border-t border-border/40 px-4 py-2 md:hidden">
        {navItems.map((item) => (
          <Link
            key={item.href}
            href={getLocalizedHref(item.href, locale)}
            className="whitespace-nowrap text-sm transition-colors hover:text-foreground text-muted-foreground"
          >
            {item.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
