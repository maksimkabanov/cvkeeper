"use client";

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
} from "react";
import {
  defaultLocale,
  isLocale,
  getNestedTranslation,
  mergeDictionaries,
  type Locale,
} from "./core";

type TranslationDictionary = Record<string, any>;

type I18nContextType = {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: (key: string, fallback?: string) => string;
};

const I18nContext = createContext<I18nContextType | null>(null);

// Ищет локаль в любом месте пути (решает проблему с /workplace/ru)
function getLocaleFromUrl(): Locale {
  if (typeof window === "undefined") return defaultLocale;
  const segments = window.location.pathname.split("/").filter(Boolean);
  const found = segments.find(isLocale);
  return (found as Locale) || defaultLocale;
}

export function I18nProvider({
  children,
  initialLocale,
  resources,
}: {
  children: React.ReactNode;
  initialLocale?: Locale;
  resources: Record<Locale, TranslationDictionary>;
}) {
  // Подмешиваем словари UI компонентов
  const mergedResources = useMemo(
    () => mergeDictionaries(resources),
    [resources],
  );

  const [locale, setLocaleState] = useState<Locale>(() => {
    if (initialLocale && isLocale(initialLocale)) return initialLocale;
    return getLocaleFromUrl();
  });

  useEffect(() => {
    const handlePopState = () => setLocaleState(getLocaleFromUrl());
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  const setLocale = useCallback(
    (newLocale: Locale) => {
      if (!isLocale(newLocale) || newLocale === locale) return;

      setLocaleState(newLocale);

      if (typeof window !== "undefined") {
        const pathname = window.location.pathname;
        const segments = pathname.split("/").filter(Boolean);
        const existingLocaleIndex = segments.findIndex(isLocale);

        if (existingLocaleIndex !== -1) {
          segments[existingLocaleIndex] = newLocale;
        } else {
          segments.unshift(newLocale);
        }

        const newPath = "/" + segments.join("/");
        window.history.pushState({}, "", newPath + window.location.search);
        window.dispatchEvent(new Event("localeChange"));
      }
    },
    [locale],
  );

  const t = useCallback(
    (key: string, fallback?: string): string => {
      const activeDict = mergedResources[locale] || {};
      const value = getNestedTranslation(activeDict, key);
      if (typeof value === "string") return value;

      const fallbackDict = mergedResources[defaultLocale] || {};
      const fallbackValue = getNestedTranslation(fallbackDict, key);
      if (typeof fallbackValue === "string") return fallbackValue;

      return fallback || key;
    },
    [locale, mergedResources],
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
