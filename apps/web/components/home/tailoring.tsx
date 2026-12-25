import Link from "next/link";
import { type Locale } from "@repo/i18n";
import { getLocalizedHref } from "@repo/ui/lib/utils";
import { resources } from "../../lib/i18n";
import { SuggestedEdit } from "../suggested-edit";
import { Points } from "./points";

/** What AI suggests for a vacancy: the quick way to a version. */
export function Tailoring({ locale }: { locale: Locale }) {
  const { title, text, points, limit, more, mock } =
    resources[locale].home.tailoring;

  return (
    <section className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-8 border-t border-border px-4 py-10 sm:px-6 sm:py-14 lg:grid-cols-2 lg:gap-16">
      <Points title={title} text={text} points={points}>
        <p className="mt-5 text-sm text-muted-foreground">{limit}</p>
        <Link
          href={getLocalizedHref("tailoring", locale)}
          className="mt-3 inline-block font-medium text-primary underline underline-offset-4"
        >
          {more}
        </Link>
      </Points>

      {/* A drawing of what the text says; decoration for a screen reader. */}
      <div aria-hidden className="rounded-3xl bg-mist p-5 sm:p-8">
        <SuggestedEdit texts={mock} />
      </div>
    </section>
  );
}
