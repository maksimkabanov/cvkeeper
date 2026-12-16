"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import { type Locale } from "@repo/i18n";
import {
  hasColors,
  templateShot,
  type ShotColor,
  type TemplateId,
} from "../lib/template-shots";
import { ColorSwatches, type ColorNames } from "./color-swatches";
import { ResumeSheet } from "./resume-sheet";

/** One template of the templates page: what it is for and its first page, in a colour of choice. */
export function TemplateShowcase({
  locale,
  template,
  name,
  text,
  facts,
  initialColor,
  colorLabel,
  colorNames,
  imageAlt,
}: {
  locale: Locale;
  template: TemplateId;
  name: string;
  text: string;
  facts: string[];
  initialColor: ShotColor;
  colorLabel: string;
  colorNames: ColorNames;
  imageAlt: string;
}) {
  const [color, setColor] = useState(initialColor);

  return (
    <section
      id={template}
      className="group grid items-center gap-10 border-t border-border py-16 sm:py-24 lg:grid-cols-2 lg:gap-20"
    >
      <div className="rounded-3xl bg-mist p-6 sm:p-12 lg:group-even:order-2">
        <ResumeSheet
          image={templateShot(locale, template, color)}
          alt={imageAlt}
          className="mx-auto w-full max-w-[26rem]"
        />
      </div>
      <div>
        <h2 className="text-3xl font-semibold tracking-[-0.03em] sm:text-5xl">
          {name}
        </h2>
        <p className="mt-5 text-lg leading-relaxed text-muted-foreground">
          {text}
        </p>
        <ul className="mt-7 space-y-3">
          {facts.map((fact) => (
            <li key={fact} className="flex gap-3">
              <Check
                className="mt-0.5 size-5 shrink-0 text-primary"
                aria-hidden
              />
              {fact}
            </li>
          ))}
        </ul>
        {hasColors(template) && (
          <div className="mt-8">
            <p className="mb-3 text-sm font-medium">{colorLabel}</p>
            <ColorSwatches
              label={colorLabel}
              names={colorNames}
              value={color}
              onChange={setColor}
            />
          </div>
        )}
      </div>
    </section>
  );
}
