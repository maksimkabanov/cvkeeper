"use client";

import { useLocale } from "next-intl";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { locales, type Locale } from "@/i18n/config";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const localeLabels: Record<Locale, string> = {
  en: "English",
  ru: "Русский",
  es: "Español",
};

type LanguageSelectorProps = {
  label: string;
  locale?: Locale;
};

export function LanguageSelector({ label, locale }: LanguageSelectorProps) {
  const preferredLocale = useLocale() as Locale;
  const currentLocale = locale || preferredLocale;
  const pathname = usePathname();

  function getLocalizedPath(targetLocale: Locale) {
    const segments = pathname.split("/");

    if (locales.includes(segments[1] as Locale)) {
      segments.splice(1, 1);
    }

    const cleanPathname = segments.join("/") || "/";

    return `/${targetLocale}${cleanPathname === "/" ? "" : cleanPathname}`;
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className="flex h-9 w-[140px] items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm font-medium ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 hover:bg-accent hover:text-accent-foreground cursor-pointer"
        aria-label={label}
      >
        <span>{localeLabels[currentLocale]}</span>
        <span className="text-xs text-muted-foreground">▼</span>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="start" className="w-[140px]">
        {locales.map((loc) => {
          const isCurrent = loc === currentLocale;

          return (
            <DropdownMenuItem key={loc} disabled={isCurrent} className="p-0">
              <Link
                href={getLocalizedPath(loc)}
                className={`flex w-full h-full px-2 py-1.5 cursor-pointer text-sm ${
                  isCurrent ? "font-bold text-primary" : ""
                }`}
              >
                {localeLabels[loc]}
              </Link>
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
