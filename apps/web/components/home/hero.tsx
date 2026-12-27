import {
  ArrowRight,
  Copy,
  FileUp,
  Link2,
  type LucideIcon,
  Palette,
  Replace,
  Sparkles,
} from "lucide-react";
import Link from "next/link";
import { type Locale } from "@repo/i18n";
import { cn, getLocalizedHref } from "@repo/ui/lib/utils";
import { resources } from "../../lib/i18n";
import { homeFunctions, type HomeFunctionId } from "../../lib/functions";
import { signInPath, signUpPath } from "../../lib/site";
import { FunctionList } from "../function-list";

const ICONS: Record<HomeFunctionId, LucideIcon> = {
  tailor: Sparkles,
  "pdf-import": FileUp,
  versions: Copy,
  share: Link2,
  "find-and-replace": Replace,
  templates: Palette,
};

/** The way to `/business`: beside the list on a wide screen, under it on a phone, where the list must begin high. */
function BusinessLink({
  locale,
  className,
}: {
  locale: Locale;
  className: string;
}) {
  return (
    <Link
      href={getLocalizedHref("business", locale)}
      className={cn(
        "inline-flex items-center gap-2 text-white/75 underline decoration-white/40 underline-offset-4 hover:text-white",
        className,
      )}
    >
      {resources[locale].home.hero.business}
      <ArrowRight className="size-4 shrink-0" aria-hidden />
    </Link>
  );
}

/**
 * The first screen: the idea and what the product does. On a laptop the title of the first section is on screen under it
 * without scrolling, on a phone the top of the list is: otherwise visitors take it for the whole page.
 */
export function Hero({ locale }: { locale: Locale }) {
  const { home, nav, start } = resources[locale];
  const { hero } = home;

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
          <p className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-white/75 sm:mt-7">
            <a
              href={signUpPath(locale)}
              className="rounded-lg border border-white/40 px-3.5 py-1.5 font-medium text-white transition-colors outline-none hover:border-white hover:bg-white/10 focus-visible:ring-3 focus-visible:ring-white/60"
            >
              {start.link}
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
          </p>
          <BusinessLink locale={locale} className="mt-6 max-lg:hidden" />
        </div>
        <div>
          <FunctionList
            label={hero.list}
            functions={homeFunctions(locale)}
            icons={ICONS}
          />
          <BusinessLink locale={locale} className="mt-5 lg:hidden" />
        </div>
      </div>
    </section>
  );
}
