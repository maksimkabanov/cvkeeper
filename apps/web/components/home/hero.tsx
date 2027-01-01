import Link from "next/link";
import { ArrowDown, ArrowRight } from "lucide-react";
import { type Locale } from "@repo/i18n";
import { getLocalizedHref } from "@repo/ui/lib/utils";
import { resources } from "../../lib/i18n";
import { signInPath, signUpPath } from "../../lib/site";
import { VacancyList } from "./vacancy-list";

/**
 * The first screen: the idea, a picture of it and the two reasons people come with, each with its own way. Companies
 * get one line with a link and nothing else here. On a laptop all of it is on screen without scrolling; on a phone the
 * ways come before the picture.
 */
export function Hero({ locale }: { locale: Locale }) {
  const { home, nav, start } = resources[locale];
  const { hero } = home;
  const ways = [
    { ...hero.job, href: "#job" },
    { ...hero.simple, href: "#simple" },
  ];

  return (
    <section className="bg-pine text-white">
      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-x-14 gap-y-8 px-4 py-7 sm:px-6 lg:grid-cols-[1.2fr_1fr] lg:gap-y-4 lg:py-5">
        <div className="self-center">
          <h1 className="text-[2.1rem] leading-[1.06] font-semibold tracking-[-0.035em] sm:text-5xl">
            {hero.title}{" "}
            <span className="block text-marker">{hero.titleAccent}</span>
          </h1>
          <p className="mt-4 max-w-xl text-lg leading-snug text-white/80 sm:leading-relaxed">
            {hero.subtitle}
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3 text-white/75">
            <a
              href={signUpPath(locale)}
              className="inline-flex h-12 items-center rounded-xl bg-white px-6 font-medium text-pine transition-colors outline-none hover:bg-mist focus-visible:ring-3 focus-visible:ring-white/60 focus-visible:ring-offset-2 focus-visible:ring-offset-pine"
            >
              {hero.button}
            </a>
            <span>
              {start.account}{" "}
              <a
                href={signInPath(locale)}
                className="font-medium text-white underline underline-offset-4"
              >
                {nav.signIn}
              </a>
            </span>
          </div>
        </div>

        <nav aria-label={hero.ways} className="lg:col-span-2 lg:row-start-2">
          <ul className="divide-y divide-white/20 border-t border-white/20 md:grid md:grid-cols-2 md:gap-8 md:divide-y-0 md:border-t-0">
            {ways.map(({ title, text, href }) => (
              <li key={href} className="md:border-t md:border-white/20">
                <a
                  href={href}
                  className="group flex items-start gap-3 rounded-md py-3 outline-none focus-visible:ring-3 focus-visible:ring-white/60"
                >
                  <span className="min-w-0 flex-1 leading-snug">
                    <span className="block text-lg font-semibold underline decoration-transparent underline-offset-4 transition-colors group-hover:decoration-white/60">
                      {title}
                    </span>
                    <span className="mt-0.5 block text-sm text-white/75">
                      {text}
                    </span>
                  </span>
                  <ArrowDown
                    className="mt-1 size-5 shrink-0 text-white/60"
                    aria-hidden
                  />
                </a>
              </li>
            ))}
          </ul>
          <p className="border-t border-white/20 pt-3 text-white/75">
            {hero.business.question}{" "}
            <Link
              href={getLocalizedHref("business", locale)}
              className="rounded-sm font-medium text-white underline underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-white/60"
            >
              {hero.business.link}
              <ArrowRight className="ml-1.5 inline size-4" aria-hidden />
            </Link>
          </p>
        </nav>

        <div aria-hidden className="self-center lg:col-start-2 lg:row-start-1">
          <VacancyList texts={home.vacancies} />
        </div>
      </div>
    </section>
  );
}
