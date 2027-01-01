"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { locales, withLocale, type Locale } from "@repo/i18n";

const LANGUAGE_NAMES: Record<Locale, string> = {
  en: "English",
  es: "Español",
  ru: "Русский",
};

/** The page of a link has no address in a language: from there the choice leads to the home page. */
const LINK = /^\/[ro](\/|$)/;

type Props = {
  current: Locale;
  className?: string;
  linkClassName?: string;
  onChoose?: () => void;
};

/** Links to the shown page in every language. The address keeps the choice: every link of a page leads on in its language. */
export function LanguageLinks({
  current,
  className,
  linkClassName,
  onChoose,
}: Props) {
  const address = usePathname();
  const pathname = LINK.test(address) ? "/" : address;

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
            className={linkClassName}
            onClick={onChoose}
          >
            {LANGUAGE_NAMES[locale]}
          </Link>
        </li>
      ))}
    </ul>
  );
}
