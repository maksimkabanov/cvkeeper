"use client";

import { useParams } from "next/navigation";
import { defaultLocale, isLocale, type Locale } from "@repo/i18n";
import { NotFoundSheet } from "./not-found-sheet";

type Texts = { title: string; description: string; button: string };

export function NotFoundView({ texts }: { texts: Record<Locale, Texts> }) {
  const { locale: param } = useParams<{ locale: string }>();
  const locale = isLocale(param) ? param : defaultLocale;
  const { title, description, button } = texts[locale];

  return (
    <NotFoundSheet
      title={title}
      text={description}
      button={button}
      home={`/${locale}`}
    />
  );
}
