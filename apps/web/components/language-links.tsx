"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { languageCookie, locales, type Locale } from "@repo/i18n";
import { withLocale } from "../lib/with-locale";

const LANGUAGE_NAMES: Record<Locale, string> = {
  en: "English",
  es: "Español",
  fr: "Français",
  pt: "Português",
  ru: "Русский",
};

type Props = {
  current: Locale;
  className?: string;
  linkClassName?: string;
};

/** Links to the shown page in every language. A click is the choice of a language, and is remembered. */
export function LanguageLinks({ current, className, linkClassName }: Props) {
  const pathname = usePathname();

  return (
    <ul className={className}>
      {locales.map((locale) => (
        <li key={locale}>
          <Link
            href={withLocale(pathname, locale)}
            scroll={false}
            // Few visitors change the language: do not load four more pages for each.
            prefetch={false}
            hrefLang={locale}
            lang={locale}
            aria-current={locale === current ? "true" : undefined}
            onClick={() => {
              document.cookie = languageCookie(locale);
            }}
            className={linkClassName}
          >
            {LANGUAGE_NAMES[locale]}
          </Link>
        </li>
      ))}
    </ul>
  );
}
