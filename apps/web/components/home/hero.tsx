import Image from "next/image";
import {
  ArrowRight,
  BadgeCheck,
  FileUp,
  MousePointerClick,
  Palette,
} from "lucide-react";
import { type Locale } from "@repo/i18n";
import { cn } from "@repo/ui/lib/utils";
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

/** What the product does, at the bottom of the first screen; each leads to its section. */
function Facts({ locale }: { locale: Locale }) {
  const { facts } = resources[locale].home.hero;
  const items = [
    { icon: FileUp, text: facts.pdf, href: "#pdf" },
    { icon: MousePointerClick, text: facts.editing, href: "#editing" },
    { icon: Palette, text: facts.templates, href: "#templates" },
    { icon: BadgeCheck, text: facts.free, href: "#faq" },
  ];

  return (
    <div className="relative border-y border-border bg-white">
      <ul className="mx-auto grid max-w-6xl grid-cols-2 gap-x-4 px-4 py-2 sm:px-6 lg:grid-cols-4">
        {items.map(({ icon: Icon, text, href }) => (
          <li key={href}>
            <a
              href={href}
              className="flex h-full items-center gap-2.5 rounded-md py-3 text-sm font-medium transition-colors outline-none hover:text-primary focus-visible:ring-3 focus-visible:ring-ring/50 sm:text-base"
            >
              <Icon className="size-5 shrink-0 text-primary" aria-hidden />
              {text}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * The first screen. It is kept low enough for the facts under it, and on a laptop the start of the next section, to
 * show without scrolling: otherwise visitors take it for the whole page.
 */
export function Hero({ locale }: { locale: Locale }) {
  const { hero } = resources[locale].home;
  const { items } = resources[locale].templates;

  return (
    <>
      <section className="overflow-hidden bg-mist">
        <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-8 px-4 pt-8 sm:px-6 sm:pt-12 lg:grid-cols-[1.15fr_1fr] lg:pt-10">
          <div className="lg:pb-10">
            <h1 className="text-[2.35rem] leading-[1.04] font-semibold tracking-[-0.04em] sm:text-6xl">
              {hero.title}{" "}
              <span className="block text-primary">{hero.titleAccent}</span>
            </h1>
            <p className="mt-4 max-w-lg text-lg leading-snug text-muted-foreground sm:mt-5 sm:text-xl sm:leading-relaxed">
              {hero.subtitle}
            </p>
            <div className="mt-6 flex flex-col gap-3 sm:mt-7 sm:flex-row">
              <a href={signUpPath(locale)} className={buttonClass("primary")}>
                {resources[locale].nav.create}
                <ArrowRight className="size-4" aria-hidden />
              </a>
              <a
                href={pdfImportPath(locale)}
                className={buttonClass("outline")}
              >
                <FileUp className="size-4" aria-hidden />
                {hero.secondary}
              </a>
            </div>
            <p className="mt-3 text-sm text-muted-foreground">{hero.note}</p>
          </div>

          {/* Shorter than the sheets: they run off the bottom edge of the section. */}
          <div className="relative mx-auto aspect-[1/0.5] w-full max-w-[34rem] lg:aspect-[1/0.88] lg:max-w-none">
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
      <Facts locale={locale} />
    </>
  );
}
