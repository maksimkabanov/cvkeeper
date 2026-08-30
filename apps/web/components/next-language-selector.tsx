"use client";

import { usePathname, useRouter } from "next/navigation";
import { LanguageSelector } from "@repo/ui/components/language-selector";
import { Locale } from "@repo/i18n";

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

    const segments = pathname.split("/");
    segments[1] = newLocale; // меняем сегмент локали в URL

    router.push(segments.join("/"));
  };

  return (
    <LanguageSelector
      label={label}
      currentLocale={currentLocale}
      onLanguageChange={handleLanguageChange}
    />
  );
}
