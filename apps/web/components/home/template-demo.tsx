"use client";

import { useState } from "react";
import Link from "next/link";
import { locales, type Locale } from "@repo/i18n";
import { cn, getLocalizedHref } from "@repo/ui/lib/utils";
import {
  hasColors,
  TEMPLATE_IDS,
  templateShot,
  type ShotColor,
  type TemplateId,
} from "../../lib/template-shots";
import { ColorSwatches, type ColorNames } from "../color-swatches";
import { ResumeSheet } from "../resume-sheet";

const LANGUAGE_NAMES: Record<Locale, string> = {
  en: "English",
  es: "Español",
  fr: "Français",
  pt: "Português",
  ru: "Русский",
};

type DemoTexts = {
  title: string;
  text: string;
  all: string;
  template: string;
  color: string;
  language: string;
  languageNote: string;
  noColor: string;
  colors: ColorNames;
};

type Choice<T> = { id: T; name: string };

function Choices<T extends string>({
  label,
  items,
  value,
  onChange,
}: {
  label: string;
  items: Choice<T>[];
  value: T;
  onChange: (id: T) => void;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className="inline-flex flex-wrap gap-1 rounded-xl bg-mist p-1"
    >
      {items.map(({ id, name }) => (
        <button
          key={id}
          type="button"
          aria-pressed={id === value}
          onClick={() => onChange(id)}
          className={cn(
            "h-10 cursor-pointer rounded-lg px-3.5 text-sm font-medium transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
            id === value
              ? "bg-white shadow-sm"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          {name}
        </button>
      ))}
    </div>
  );
}

/** Switches the template, colour and language of the same resume. */
export function TemplateDemo({
  locale,
  texts,
  names,
  imageAlt,
}: {
  locale: Locale;
  texts: DemoTexts;
  names: Record<TemplateId, string>;
  imageAlt: string;
}) {
  const [template, setTemplate] = useState<TemplateId>("classic");
  const [color, setColor] = useState<ShotColor>("indigo");
  const [language, setLanguage] = useState<Locale>(locale);

  return (
    <section className="mx-auto grid max-w-6xl items-center gap-10 border-t border-border px-4 py-10 sm:px-6 sm:py-14 lg:grid-cols-2 lg:gap-20">
      <div>
        <h2 className="text-3xl font-semibold tracking-[-0.03em] sm:text-4xl">
          {texts.title}
        </h2>
        <p className="mt-4 text-lg leading-relaxed text-muted-foreground">
          {texts.text}
        </p>

        <div className="mt-7 space-y-5">
          <div>
            <p className="mb-2.5 text-sm font-medium">{texts.template}</p>
            <Choices
              label={texts.template}
              items={TEMPLATE_IDS.map((id) => ({ id, name: names[id] }))}
              value={template}
              onChange={setTemplate}
            />
          </div>
          <div>
            <p className="mb-2.5 text-sm font-medium">{texts.color}</p>
            {/* Same height either way, so the controls below stay put. */}
            <div className="flex min-h-10 items-center">
              {hasColors(template) ? (
                <ColorSwatches
                  label={texts.color}
                  names={texts.colors}
                  value={color}
                  onChange={setColor}
                />
              ) : (
                <p className="text-sm text-muted-foreground">{texts.noColor}</p>
              )}
            </div>
          </div>
          <div>
            <p className="mb-2.5 text-sm font-medium">{texts.language}</p>
            <Choices
              label={texts.language}
              items={locales.map((id) => ({ id, name: LANGUAGE_NAMES[id] }))}
              value={language}
              onChange={setLanguage}
            />
            <p className="mt-3 max-w-sm text-sm text-muted-foreground">
              {texts.languageNote}
            </p>
          </div>
        </div>
        <Link
          href={getLocalizedHref("templates", locale)}
          className="mt-6 inline-block font-medium text-primary underline underline-offset-4"
        >
          {texts.all}
        </Link>
      </div>

      <ResumeSheet
        image={templateShot(language, template, color)}
        alt={imageAlt.replace("{template}", names[template])}
        className="mx-auto w-full max-w-[24rem]"
      />
    </section>
  );
}
