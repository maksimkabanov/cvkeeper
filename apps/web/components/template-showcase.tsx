"use client";

import { useState } from "react";
import { ArrowRight, Check } from "lucide-react";
import { type Locale } from "@repo/i18n";
import {
  hasColors,
  templateShot,
  type ShotColor,
  type TemplateId,
} from "../lib/template-shots";
import { signUpPath } from "../lib/site";
import { buttonClass } from "./button-link";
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
  createLabel,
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
  createLabel: string;
}) {
  const [color, setColor] = useState(initialColor);

  return (
    <section
      id={template}
      className="group grid items-center gap-10 border-t border-border py-10 sm:py-14 lg:grid-cols-2 lg:gap-20"
    >
      <div className="rounded-3xl bg-mist p-6 sm:p-8 lg:group-even:order-2">
        <ResumeSheet
          image={templateShot(locale, template, color)}
          alt={imageAlt}
          className="mx-auto w-full max-w-[26rem]"
        />
      </div>
      <div>
        <h2 className="text-3xl font-semibold tracking-[-0.03em] sm:text-4xl">
          {name}
        </h2>
        <p className="mt-4 text-lg leading-relaxed text-muted-foreground">
          {text}
        </p>
        <ul className="mt-6 space-y-3">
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
          <div className="mt-6">
            <p className="mb-3 text-sm font-medium">{colorLabel}</p>
            <ColorSwatches
              label={colorLabel}
              names={colorNames}
              value={color}
              onChange={setColor}
            />
          </div>
        )}
        <a
          href={signUpPath(locale)}
          className={buttonClass("primary", "mt-8 w-full sm:w-auto")}
        >
          {createLabel}
          <ArrowRight className="size-4" aria-hidden />
        </a>
      </div>
    </section>
  );
}
