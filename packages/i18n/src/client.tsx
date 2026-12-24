"use client";

import React, { createContext, useCallback, useContext, useMemo, useState } from "react";
import { defaultLocale, getNestedTranslation, type Locale } from "./core";
import { latestOnly } from "./latest-only";

/** The texts of one language. */
export type Dictionary = Record<string, unknown>;

type I18nContextType = {
  locale: Locale;
  /** Loads the texts of a language, then changes to it. Rejects, still in the old one, when they do not load. */
  setLocale: (locale: Locale) => Promise<void>;
  t: (key: string, fallback?: string) => string;
};

const I18nContext = createContext<I18nContextType | null>(null);

export function I18nProvider({
  children,
  initialLocale,
  initialDictionary,
  loadDictionary,
  onLocaleChange,
}: {
  children: React.ReactNode;
  initialLocale: Locale;
  initialDictionary: Dictionary;
  /** Loads one language, so that nobody downloads the others. The same function in every render. */
  loadDictionary: (locale: Locale) => Promise<Dictionary>;
  /** The language changes, with its texts loaded. */
  onLocaleChange?: (locale: Locale) => void;
}) {
  const [{ locale, dictionary }, setShown] = useState({
    locale: initialLocale,
    dictionary: initialDictionary,
  });
  const loadLatest = useMemo(() => latestOnly(loadDictionary), [loadDictionary]);

  const setLocale = useCallback(
    async (newLocale: Locale) => {
      const loaded = await loadLatest(newLocale);
      if (!loaded) return;
      // First the host: what loads again for the new language must already be asked for in it
      onLocaleChange?.(newLocale);
      setShown({ locale: newLocale, dictionary: loaded });
    },
    [loadLatest, onLocaleChange],
  );

  const t = useCallback(
    (key: string, fallback?: string): string => {
      const value = getNestedTranslation(dictionary, key);
      return typeof value === "string" ? value : fallback || key;
    },
    [dictionary],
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
      setLocale: () => Promise.resolve(),
      t: (key: string, fallback?: string) => fallback || key,
    };
  }
  return context;
}
