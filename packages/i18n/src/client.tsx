"use client";

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
} from "react";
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

function getLocaleFromUrl(): Locale | null {
  if (typeof window === "undefined") return null;
  const segments = window.location.pathname.split("/").filter(Boolean);
  const found = segments.find(isLocale);
  return found && isLocale(found) ? found : null;
}

function resolveLocale(initialLocale?: string): Locale {
  const urlLocale = getLocaleFromUrl();
  if (urlLocale) return urlLocale;
  if (initialLocale && isLocale(initialLocale)) return initialLocale;
  return defaultLocale;
}

export function I18nProvider({
  children,
  initialLocale,
  resources,
  basePath = "",
  onNavigate,
}: {
  children: React.ReactNode;
  initialLocale?: Locale;
  resources: Record<Locale, TranslationDictionary>;
  basePath?: string; // Например, "/workplace" для SPA
  /** Opens the address of another language instead of switching in place. */
  onNavigate?: (newPath: string, newLocale: Locale) => void;
}) {
  const [locale, setLocaleState] = useState<Locale>(() =>
    resolveLocale(initialLocale),
  );

  // Синхронизация, если initialLocale обновился сверху (например, при навигации в Next.js)
  useEffect(() => {
    if (initialLocale && isLocale(initialLocale) && initialLocale !== locale) {
      setLocaleState(initialLocale);
    }
  }, [initialLocale, locale]);

  useEffect(() => {
    const handlePopState = () => {
      const urlLocale = getLocaleFromUrl();
      if (urlLocale) setLocaleState(urlLocale);
    };
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  const setLocale = useCallback(
    (newLocale: Locale) => {
      if (!isLocale(newLocale) || newLocale === locale) return;

      // With `onNavigate` the host decides: until it moves, nothing changes
      if (!onNavigate) setLocaleState(newLocale);

      if (typeof window !== "undefined") {
        const cleanBase = basePath.replace(/^\/|\/$/g, "");
        const segments = window.location.pathname.split("/").filter(Boolean);
        const existingLocaleIndex = segments.findIndex(isLocale);

        if (existingLocaleIndex !== -1) {
          segments[existingLocaleIndex] = newLocale;
        } else if (cleanBase && segments[0] === cleanBase) {
          segments.splice(1, 0, newLocale);
        } else {
          segments.unshift(newLocale);
        }

        const newPath = "/" + segments.join("/") + window.location.search;

        if (onNavigate) {
          onNavigate(newPath, newLocale);
        } else {
          window.history.pushState({}, "", newPath);
          window.dispatchEvent(new Event("localeChange"));
        }
      }
    },
    [locale, basePath, onNavigate],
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
