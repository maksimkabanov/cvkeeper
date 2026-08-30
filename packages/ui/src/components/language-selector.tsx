"use client";

import { locales, useTranslation, type Locale } from "@repo/i18n";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "./ui/dropdown-menu";

const localeLabels: Record<Locale, string> = {
  en: "English",
  ru: "Русский",
  es: "Español",
};

type LanguageSelectorProps = {
  label?: string;
  currentLocale?: Locale;
  onLanguageChange?: (newLocale: Locale) => void;
};

export function LanguageSelector({
  label,
  currentLocale,
  onLanguageChange,
}: LanguageSelectorProps) {
  const { locale: contextLocale, setLocale } = useTranslation();
  const activeLocale: Locale = currentLocale || contextLocale || "ru";

  const handleSelect = (newLocale: Locale) => {
    // 1. Меняем в контексте SPA/i18n
    setLocale(newLocale);

    // 2. Если мы в Next.js — сработает переданный редирект
    if (onLanguageChange) {
      onLanguageChange(newLocale);
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className="flex h-9 w-[140px] items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm font-medium ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 hover:bg-accent hover:text-accent-foreground cursor-pointer"
        aria-label={label || "Select Language"}
      >
        <span>{localeLabels[activeLocale] || activeLocale}</span>
        <span className="text-xs text-muted-foreground">▼</span>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="start" className="w-[140px]">
        {locales.map((loc) => {
          const isCurrent = loc === activeLocale;

          return (
            <DropdownMenuItem
              key={loc}
              disabled={isCurrent}
              onClick={() => handleSelect(loc)}
              className={`flex w-full px-2 py-1.5 cursor-pointer text-sm ${
                isCurrent ? "font-bold text-primary" : ""
              }`}
            >
              {localeLabels[loc]}
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
