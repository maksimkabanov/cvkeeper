import Link from "next/link";
import { type Locale } from "@repo/i18n";
import { getLocalizedHref } from "@repo/ui/lib/utils";
import { resources } from "../../lib/i18n";
import { productJsonLd } from "../../lib/structured-data";
import { Comparison } from "../comparison";
import { FaqList } from "../faq-list";
import { Features } from "../home/features";
import { JsonLd } from "../json-ld";
import { EditOnPage } from "../home/edit-on-page";
import { Hero } from "../home/hero";
import { PdfImport } from "../home/pdf-import";
import { TemplateDemo } from "../home/template-demo";
import { Versions } from "../home/versions";

/** How many of the questions the home page shows. */
const FAQ_COUNT = 3;
/** How many rows of the comparison; the page about the product has them all. */
const COMPARISON_ROWS = 3;

export function HomePage({ locale }: { locale: Locale }) {
  const { home, templates, faq } = resources[locale];
  const { classic, highlight, simple } = templates.items;

  return (
    <>
      <JsonLd data={productJsonLd(locale)} />
      <Hero locale={locale} />
      <TemplateDemo
        locale={locale}
        texts={home.demo}
        names={{
          classic: classic.name,
          highlight: highlight.name,
          simple: simple.name,
        }}
        imageAlt={home.hero.imageAlt}
      />
      <EditOnPage locale={locale} />
      <PdfImport locale={locale} />

      <section className="mx-auto max-w-6xl border-t border-border px-4 py-10 sm:px-6 sm:py-14">
        <h2 className="text-3xl font-semibold tracking-[-0.03em] sm:text-4xl">
          {home.why.title}
        </h2>
        <p className="mt-4 max-w-2xl text-lg leading-relaxed text-muted-foreground">
          {home.why.text}
        </p>
        <Comparison locale={locale} rows={COMPARISON_ROWS} />
        <Link
          href={getLocalizedHref("about", locale)}
          className="mt-6 inline-block font-medium text-primary underline underline-offset-4"
        >
          {home.why.link}
        </Link>
      </section>

      <section className="bg-pine text-white">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
          <div className="flex flex-wrap items-baseline justify-between gap-x-10 gap-y-3">
            <h2 className="text-3xl font-semibold tracking-[-0.03em] sm:text-4xl">
              {home.data.title}
            </h2>
            <Link
              href={getLocalizedHref("privacy", locale)}
              className="font-medium underline decoration-white/40 underline-offset-4 hover:decoration-white"
            >
              {home.data.link}
            </Link>
          </div>
          <dl className="mt-8 grid gap-6 md:grid-cols-3 md:gap-10">
            {home.data.items.map(({ title, text }) => (
              <div key={title} className="border-t border-white/20 pt-4">
                <dt className="text-xl font-semibold tracking-tight">
                  {title}
                </dt>
                <dd className="mt-1.5 leading-relaxed text-white/75">{text}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* For those who already apply for many jobs; a newcomer has the whole idea by now. */}
      <Versions locale={locale} />
      <Features locale={locale} />

      <section className="mx-auto grid max-w-6xl gap-6 border-t border-border px-4 py-10 sm:px-6 sm:py-14 lg:grid-cols-[1fr_2fr] lg:gap-10">
        <div>
          <h2 className="text-3xl font-semibold tracking-[-0.03em] sm:text-4xl">
            {home.faq.title}
          </h2>
          <Link
            href={getLocalizedHref("faq", locale)}
            className="mt-3 inline-block font-medium text-primary underline underline-offset-4"
          >
            {home.faq.more}
          </Link>
        </div>
        <FaqList items={faq.items.slice(0, FAQ_COUNT)} />
      </section>
    </>
  );
}
