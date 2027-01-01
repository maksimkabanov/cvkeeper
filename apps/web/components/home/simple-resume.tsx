import Link from "next/link";
import { type Locale } from "@repo/i18n";
import { getLocalizedHref } from "@repo/ui/lib/utils";
import { resources } from "../../lib/i18n";
import { signUpPath } from "../../lib/site";
import { buttonClass } from "../button-link";
import { PdfImport } from "./pdf-import";
import { TemplateExamples } from "./template-examples";

/** For who needs one resume and nothing else: fill it in, pick a look, download. */
export function SimpleResume({ locale }: { locale: Locale }) {
  const { hero, simple } = resources[locale].home;

  return (
    <section
      id="simple"
      className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14"
    >
      <div className="grid grid-cols-1 items-center gap-x-14 gap-y-7 lg:grid-cols-2">
        <div>
          <h2 className="text-3xl font-semibold tracking-[-0.03em] sm:text-4xl">
            {simple.title}
          </h2>
          <p className="mt-4 text-lg leading-relaxed text-muted-foreground">
            {simple.text}
          </p>
          <a
            href={signUpPath(locale)}
            className={buttonClass("primary", "mt-6")}
          >
            {hero.button}
          </a>
        </div>
        <PdfImport locale={locale} />
      </div>
      <div className="mt-10 grid grid-cols-1 items-center gap-x-14 gap-y-7 sm:mt-14 lg:grid-cols-2">
        <div className="lg:order-last">
          <h3 className="text-2xl font-semibold tracking-[-0.02em]">
            {simple.lookTitle}
          </h3>
          <p className="mt-3 text-lg leading-relaxed text-muted-foreground">
            {simple.look}
          </p>
          <Link
            href={getLocalizedHref("templates", locale)}
            className="mt-4 inline-block font-medium text-primary underline underline-offset-4"
          >
            {simple.templates}
          </Link>
        </div>
        <TemplateExamples locale={locale} />
      </div>
    </section>
  );
}
