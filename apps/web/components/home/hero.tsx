import {
  ArrowDown,
  ArrowRight,
  Copy,
  FileUp,
  Link2,
  type LucideIcon,
  Palette,
  Replace,
  Sparkles,
} from "lucide-react";
import { type Locale } from "@repo/i18n";
import { resources } from "../../lib/i18n";
import { homeFunctions, type HomeFunctionId } from "../../lib/home-functions";
import { signInPath, signUpPath } from "../../lib/site";
import { buttonClass } from "../button-link";

const ICONS: Record<HomeFunctionId, LucideIcon> = {
  tailor: Sparkles,
  "pdf-import": FileUp,
  versions: Copy,
  share: Link2,
  "find-and-replace": Replace,
  templates: Palette,
};

/** What the product does, line by line. Each leads down to its section, and the arrows say that there is more below. */
function FunctionList({ locale }: { locale: Locale }) {
  const { list } = resources[locale].home.hero;

  return (
    <nav aria-label={list}>
      <p aria-hidden className="text-sm font-medium text-white/75">
        {list}
      </p>
      <ul className="mt-2 divide-y divide-white/15 border-y border-white/15">
        {homeFunctions(locale).map(({ id, title, note }) => {
          const Icon = ICONS[id];
          return (
            <li key={id}>
              <a
                href={`#${id}`}
                className="group flex items-center gap-4 rounded-md py-2.5 outline-none focus-visible:ring-3 focus-visible:ring-marker"
              >
                <Icon className="size-6 shrink-0 text-marker" aria-hidden />
                <span className="min-w-0 flex-1 leading-snug">
                  <span className="block font-semibold group-hover:text-marker sm:text-lg sm:leading-snug">
                    {title}
                  </span>
                  <span className="block text-sm text-white/75">{note}</span>
                </span>
                <ArrowDown
                  className="size-5 shrink-0 text-white/60 transition-transform group-hover:translate-y-0.5 group-hover:text-marker"
                  aria-hidden
                />
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/**
 * The first screen: the idea and what the product does. On a laptop the title of the first section is on screen under it
 * without scrolling, on a phone the top of the list is: otherwise visitors take it for the whole page.
 */
export function Hero({ locale }: { locale: Locale }) {
  const { hero } = resources[locale].home;
  const { nav } = resources[locale];

  return (
    <section className="bg-pine text-white">
      <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-8 px-4 py-7 sm:px-6 sm:py-7 lg:grid-cols-[1.1fr_1fr] lg:gap-14">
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
        <FunctionList locale={locale} />
      </div>
    </section>
  );
}
