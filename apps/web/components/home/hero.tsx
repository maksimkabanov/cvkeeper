import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { type Locale } from "@repo/i18n";
import { cn, getLocalizedHref, getWorkspacePath } from "@repo/ui/lib/utils";
import { resources } from "../../lib/i18n";
import { signUpPath } from "../../lib/site";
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

/** The whole way from here to a resume, at the bottom of the first screen. Not links: the button above is the way in. */
function Steps({ locale }: { locale: Locale }) {
  const { steps } = resources[locale].home.hero;

  return (
    <section
      aria-label={steps.title}
      className="relative border-y border-border bg-white"
    >
      <ol className="mx-auto grid max-w-6xl gap-x-6 gap-y-4 px-4 py-5 sm:grid-cols-3 sm:px-6">
        {steps.items.map(({ title, text }, index) => (
          <li key={title} className="flex items-center gap-3">
            <span
              aria-hidden
              className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/10 font-semibold text-primary"
            >
              {index + 1}
            </span>
            <div className="leading-snug">
              <p className="font-medium">{title}</p>
              <p className="text-sm text-muted-foreground">{text}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

/**
 * The first screen. It is kept low enough for the steps under it, and on a laptop the start of the next section, to
 * show without scrolling: otherwise visitors take it for the whole page.
 */
export function Hero({ locale }: { locale: Locale }) {
  const { hero } = resources[locale].home;
  const { nav } = resources[locale];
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
                {nav.create}
                <ArrowRight className="size-4" aria-hidden />
              </a>
              <Link
                href={getLocalizedHref("about", locale)}
                className={buttonClass("outline")}
              >
                {nav.about}
              </Link>
            </div>
            {/* On a wide screen, "Sign in" is in the header; on a phone it hides in the menu. */}
            <p className="mt-4 text-muted-foreground lg:hidden">
              {hero.account}{" "}
              <a
                href={getWorkspacePath(locale)}
                className="font-medium text-primary underline underline-offset-4"
              >
                {nav.signIn}
              </a>
            </p>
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
      <Steps locale={locale} />
    </>
  );
}
