import { ArrowRight } from "lucide-react";
import { type Locale } from "@repo/i18n";
import { resources } from "../../lib/i18n";
import { signInPath, signUpPath } from "../../lib/site";
import { buttonClass } from "../button-link";
import { LiveExample } from "./live-example";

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
 * The first screen: what the product does, shown rather than told. On a laptop the steps under it are on screen without
 * scrolling, on a phone the edge of the example is: otherwise visitors take it for the whole page.
 */
export function Hero({ locale }: { locale: Locale }) {
  const { hero } = resources[locale].home;
  const { nav } = resources[locale];

  return (
    <>
      <section className="bg-pine text-white">
        <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-8 px-4 py-8 sm:px-6 sm:py-10 lg:grid-cols-[1.1fr_1fr] lg:gap-14">
          <div>
            <h1 className="text-[2.35rem] leading-[1.04] font-semibold tracking-[-0.04em] sm:text-6xl">
              {hero.title}{" "}
              <span className="block text-marker">{hero.titleAccent}</span>
            </h1>
            <p className="mt-4 max-w-lg text-lg leading-snug text-white/80 sm:mt-5 sm:text-xl sm:leading-relaxed">
              {hero.subtitle}
            </p>
            <a
              href={signUpPath(locale)}
              className={buttonClass(
                "primary",
                "mt-6 w-full bg-marker text-pine hover:bg-white focus-visible:ring-white/60 sm:mt-8 sm:w-auto",
              )}
            >
              {nav.create}
              <ArrowRight className="size-4" aria-hidden />
            </a>
            {/* On a wide screen, "Sign in" is in the header; on a phone it hides in the menu. */}
            <p className="mt-4 text-white/75 lg:hidden">
              {hero.account}{" "}
              <a
                href={signInPath(locale)}
                className="font-medium text-white underline underline-offset-4"
              >
                {nav.signIn}
              </a>
            </p>
          </div>
          <LiveExample texts={hero.example} />
        </div>
      </section>
      <Steps locale={locale} />
    </>
  );
}
