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
import { buttonClass } from "../button-link";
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
          <BusinessLink locale={locale} className="mt-7 max-lg:hidden" />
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
