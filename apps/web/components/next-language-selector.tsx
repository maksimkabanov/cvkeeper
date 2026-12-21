"use client";

import { usePathname, useRouter } from "next/navigation";
import { LanguageSelector } from "@repo/ui/components/language-selector";
import { Locale } from "@repo/i18n";
import { withLocale } from "../lib/with-locale";

type NextLanguageSelectorProps = {
  label?: string;
  currentLocale: Locale;
};

export function NextLanguageSelector({
  label,
  currentLocale,
}: NextLanguageSelectorProps) {
  const router = useRouter();
  const pathname = usePathname();

  const handleLanguageChange = (newLocale: Locale) => {
    if (!pathname) return;

    // The same page in the other language: the reader stays where they were.
    router.push(withLocale(pathname, newLocale), { scroll: false });
  };

  return (
    <LanguageSelector
      label={label}
      currentLocale={currentLocale}
      onLanguageChange={handleLanguageChange}
    />
  );
}
