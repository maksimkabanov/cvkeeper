"use client";

import React, { createContext, useCallback, useContext, useState } from "react";
import { defaultLocale, getNestedTranslation, type Locale } from "./core";

type TranslationDictionary = Record<string, any>;

type I18nContextType = {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: (key: string, fallback?: string) => string;
};

const I18nContext = createContext<I18nContextType | null>(null);

export function I18nProvider({
  children,
  initialLocale,
  resources,
  onLocaleChange,
}: {
  children: React.ReactNode;
  initialLocale: Locale;
  resources: Record<Locale, TranslationDictionary>;
  /** A person chose another language: the host remembers it. */
  onLocaleChange?: (locale: Locale) => void;
}) {
  const [locale, setLocaleState] = useState(initialLocale);

  const setLocale = useCallback(
    (newLocale: Locale) => {
      // First the host: what loads again for the new language must already be asked for in it
      onLocaleChange?.(newLocale);
      setLocaleState(newLocale);
    },
    [onLocaleChange],
  );

  const t = useCallback(
    (key: string, fallback?: string): string => {
      const activeDict = resources[locale] || {};
      const value = getNestedTranslation(activeDict, key);
      if (typeof value === "string") return value;

      const fallbackDict = resources[defaultLocale] || {};
      const fallbackValue = getNestedTranslation(fallbackDict, key);
      if (typeof fallbackValue === "string") return fallbackValue;

      return fallback || key;
    },
    [locale, resources],
  );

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
      t: (key: string, fallback?: string) => fallback || key,
    };
  }
  return context;
}
