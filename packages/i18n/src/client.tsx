"use client";

import React, { createContext, useContext, useState } from "react";
import { defaultLocale, resources, type Locale } from "./core";

type I18nContextType = {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: (key: string, fallback?: string) => string;
};

const I18nContext = createContext<I18nContextType | null>(null);

export function I18nProvider({
  children,
  initialLocale = defaultLocale,
}: {
  children: React.ReactNode;
  initialLocale?: Locale;
}) {
  const [locale, setLocale] = useState<Locale>(initialLocale);

  const t = (key: string, fallback?: string): string => {
    const translations = resources[locale]?.translation;
    const keys = key.split(".");
    let result: any = translations;

    for (const k of keys) {
      if (result && typeof result === "object") {
        result = result[k];
      } else {
        result = undefined;
        break;
      }
    }

    return typeof result === "string" ? result : fallback || key;
  };

  return (
    <I18nContext.Provider value={{ locale, setLocale, t }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useTranslation() {
  const context = useContext(I18nContext);

  if (!context) {
    return {
      locale: defaultLocale,
      setLocale: () => {},
      t: (key: string, fallback?: string) => key,
    };
  }

  return context;
}
