import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { type Locale } from "@repo/i18n";
import { getLocalizedHref } from "@repo/ui/lib/utils";
import { resources } from "../../lib/i18n";

/** The way to `/business` for the few visitors who are here for a company. */
export function Business({ locale }: { locale: Locale }) {
  const { title, text, link } = resources[locale].home.business;

  return (
    <section className="mx-auto max-w-6xl px-4 pb-10 sm:px-6 sm:pb-14">
      <div className="grid items-center gap-x-12 gap-y-5 rounded-3xl bg-mist p-6 sm:p-9 lg:grid-cols-[1fr_auto]">
        <div>
          <h2 className="text-2xl font-semibold tracking-[-0.02em] sm:text-3xl">
            {title}
          </h2>
          <p className="mt-3 max-w-2xl text-lg leading-relaxed text-muted-foreground">
            {text}
          </p>
        </div>
        <Link
          href={getLocalizedHref("business", locale)}
          className="inline-flex items-center gap-2 font-medium text-primary underline underline-offset-4"
        >
          {link}
          <ArrowRight className="size-4 shrink-0" aria-hidden />
        </Link>
      </div>
    </section>
  );
}
