import Image from "next/image";
import Link from "next/link";
import { ArrowRight, FileText } from "lucide-react";
import { type Locale } from "@repo/i18n";
import { cn, getLocalizedHref } from "@repo/ui/lib/utils";
import { resources } from "../../lib/i18n";
import { pdfImportPath, signUpPath } from "../../lib/site";
import { templateShot, type TemplateId } from "../../lib/template-shots";
import { buttonClass } from "../button-link";

/** The same resume three times, back to front. */
const SHEETS: {
  template: TemplateId;
  color: "teal" | "slate";
  className: string;
  fromX: string;
}[] = [
  {
    template: "simple",
    color: "slate",
    className: "left-0 top-[9%] w-[56%] -rotate-9 [animation-delay:150ms]",
    fromX: "35%",
  },
  {
    template: "classic",
    color: "slate",
    className: "right-0 top-[7%] w-[56%] rotate-8 [animation-delay:150ms]",
    fromX: "-35%",
  },
  {
    template: "highlight",
    color: "teal",
    className: "left-[18%] top-0 w-[64%] -rotate-1",
    fromX: "0",
  },
];

export function Hero({ locale }: { locale: Locale }) {
  const { hero } = resources[locale].home;
  const { items } = resources[locale].templates;

  return (
    <section className="overflow-hidden bg-mist">
      <div className="mx-auto grid max-w-6xl items-center gap-14 px-4 pt-14 sm:px-6 sm:pt-20 lg:grid-cols-[1.05fr_1fr] lg:gap-8 lg:pt-16">
        <div className="lg:pb-20">
          <h1 className="text-[2.6rem] leading-[1.04] font-semibold tracking-[-0.04em] sm:text-6xl xl:text-[4.1rem]">
            {hero.title}{" "}
            <span className="block text-primary">{hero.titleAccent}</span>
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted-foreground sm:text-xl">
            {hero.subtitle}
          </p>
          <div className="mt-9 flex flex-col gap-3 sm:flex-row">
            <a href={signUpPath(locale)} className={buttonClass("primary")}>
              {resources[locale].nav.create}
              <ArrowRight className="size-4" aria-hidden />
            </a>
            <Link
              href={getLocalizedHref("templates", locale)}
              className={buttonClass("outline")}
            >
              {hero.secondary}
            </Link>
          </div>
          <p className="mt-6 flex flex-wrap items-center gap-x-2 gap-y-1 text-base">
            <FileText className="size-4 shrink-0 text-primary" aria-hidden />
            <span>{hero.pdf.question}</span>
            <a
              href={pdfImportPath(locale)}
              className="font-medium text-primary underline underline-offset-4"
            >
              {hero.pdf.link}
            </a>
          </p>
          <p className="mt-3 text-sm text-muted-foreground">{hero.note}</p>
        </div>

        {/* Shorter than the sheets: they run off the bottom edge of the section. */}
        <div className="relative mx-auto aspect-[1/0.82] w-full max-w-[34rem] lg:aspect-[1/0.98] lg:max-w-none">
          {SHEETS.map(({ template, color, className, fromX }) => (
            <Image
              key={template}
              src={templateShot(locale, template, color)}
              alt={hero.imageAlt.replace("{template}", items[template].name)}
              unoptimized
              loading="eager"
              fetchPriority={template === "highlight" ? "high" : "auto"}
              style={{ "--from-x": fromX } as React.CSSProperties}
              className={cn(
                "sheet-in absolute rounded-[4px] shadow-sheet",
                className,
              )}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
