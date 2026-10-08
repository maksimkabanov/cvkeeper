"use client";

import React, { createContext, useContext, useState, useEffect } from "react";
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

// Вспомогательная функция для получения локали из текущего window.location
function getLocaleFromUrl(): Locale {
  if (typeof window === "undefined") return defaultLocale;

  const pathFirstSegment = window.location.pathname.split("/")[1];
  return isLocale(pathFirstSegment) ? pathFirstSegment : defaultLocale;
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
  const [locale, setLocaleState] = useState<Locale>(() => {
    // Priority: initialLocale -> URL -> defaultLocale
    if (initialLocale && isLocale(initialLocale)) return initialLocale;
    return getLocaleFromUrl();
  });

  // Синхронизируем локаль при изменении URL (например, при нажатии "Назад" в браузере)
  useEffect(() => {
    const handlePopState = () => {
      setLocaleState(getLocaleFromUrl());
    };
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  const setLocale = (newLocale: Locale) => {
    if (newLocale === locale) return;

    setLocaleState(newLocale);

    // Обновляем URL в браузере без перезагрузки страницы
    const pathname = window.location.pathname;
    const segments = pathname.split("/");

    if (isLocale(segments[1])) {
      segments[1] = newLocale;
    } else {
      segments.splice(1, 0, newLocale);
    }

    const newPath = segments.join("/") || "/";
    window.history.pushState({}, "", newPath + window.location.search);
  };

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
