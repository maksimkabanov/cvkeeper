"use client";

import React, { createContext, useContext, useState } from "react";
import {
  defaultLocale,
  isLocale,
  getNestedTranslation,
  type Locale,
} from "./core";

type TranslationDictionary = Record<string, any>;

type I18nContextType = {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: (key: string, fallback?: string) => string;
};

const I18nContext = createContext<I18nContextType | null>(null);

type I18nProviderProps = {
  children: React.ReactNode;
  initialLocale?: Locale;
  resources: Record<Locale, TranslationDictionary>;
};

export function I18nProvider({
  children,
  initialLocale = defaultLocale,
  resources,
}: I18nProviderProps) {
  const [locale, setLocale] = useState<Locale>(
    isLocale(initialLocale) ? initialLocale : defaultLocale,
  );

  const t = (key: string, fallback?: string): string => {
    const translations = resources[locale] || {};
    const value = getNestedTranslation(translations, key);
    return typeof value === "string" ? value : fallback || key;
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
