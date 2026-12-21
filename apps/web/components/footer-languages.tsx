"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { locales, type Locale } from "@repo/i18n";
import { withLocale } from "../lib/with-locale";

const LANGUAGE_NAMES: Record<Locale, string> = {
  en: "English",
  es: "Español",
  fr: "Français",
  pt: "Português",
  ru: "Русский",
};

/** Links to the shown page in every language. */
export function FooterLanguages({ title }: { title: string }) {
  const pathname = usePathname();

  return (
    <nav aria-label={title}>
      <p className="text-sm font-medium">{title}</p>
      <ul className="mt-3 space-y-2.5 text-sm text-muted-foreground">
        {locales.map((locale) => (
          <li key={locale}>
            <Link
              href={withLocale(pathname, locale)}
              scroll={false}
              hrefLang={locale}
              lang={locale}
              className="transition-colors hover:text-foreground"
            >
              {LANGUAGE_NAMES[locale]}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
