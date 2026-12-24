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
  fr: "Français",
  pt: "Português",
};

type LanguageSelectorProps = {
  label?: string;
  onSelect: (locale: Locale) => void;
};

export function LanguageSelector({ label, onSelect }: LanguageSelectorProps) {
  const { locale: activeLocale } = useTranslation();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className="flex h-9 w-[140px] items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm font-medium ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 hover:bg-accent hover:text-accent-foreground cursor-pointer"
        aria-label={`${label || "Select Language"}: ${localeLabels[activeLocale]}`}
      >
        <span>{localeLabels[activeLocale]}</span>
        <span aria-hidden="true" className="text-xs text-muted-foreground">▼</span>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="start" className="w-[140px]">
        {locales.map((loc) => {
          const isCurrent = loc === activeLocale;

          return (
            <DropdownMenuItem
              key={loc}
              // Not disabled: a language that was only guessed becomes a choice with a click
              aria-current={isCurrent ? "true" : undefined}
              onClick={() => onSelect(loc)}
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
