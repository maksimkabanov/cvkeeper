"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { defaultLocale, isLocale, type Locale } from "@repo/i18n";
import { buttonClass } from "./button-link";

type Texts = { title: string; description: string; button: string };

export function NotFoundView({ texts }: { texts: Record<Locale, Texts> }) {
  const { locale: param } = useParams<{ locale: string }>();
  const locale = isLocale(param) ? param : defaultLocale;
  const { title, description, button } = texts[locale];

  return (
    <div className="mx-auto flex max-w-xl flex-col items-center px-4 py-24 text-center sm:py-32">
      <p
        aria-hidden
        className="flex aspect-[210/297] w-36 -rotate-6 items-center justify-center rounded-sm bg-white text-5xl font-semibold tracking-tighter text-primary shadow-sheet"
      >
        404
      </p>
      <h1 className="mt-12 text-4xl font-semibold tracking-tight">{title}</h1>
      <p className="mt-4 text-lg text-muted-foreground">{description}</p>
      <Link href={`/${locale}`} className={buttonClass("primary", "mt-8")}>
        {button}
      </Link>
    </div>
  );
}
