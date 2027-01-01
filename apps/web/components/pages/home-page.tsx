import Link from "next/link";
import { type Locale } from "@repo/i18n";
import { getLocalizedHref } from "@repo/ui/lib/utils";
import { allFeatures } from "../../content/features";
import { resources } from "../../lib/i18n";
import { productJsonLd } from "../../lib/structured-data";
import { Disclosure } from "../disclosure";
import { JsonLd } from "../json-ld";
import { Business } from "../home/business";
import { Hero } from "../home/hero";
import { OnePlace } from "../home/one-place";
import { Price } from "../home/price";
import { SimpleResume } from "../home/simple-resume";
import { Story } from "../home/story";
import { StartHint } from "../start-hint";

/** Features without a section of their own that people ask about before they start. */
const ASKED_FIRST = ["ai-honesty", "ats", "not-yet"];

export function HomePage({ locale }: { locale: Locale }) {
  const { home } = resources[locale];

  return (
    <>
      <JsonLd data={productJsonLd(locale)} />
      <Hero locale={locale} />
      <Story locale={locale} />
      <OnePlace locale={locale} />
      <SimpleResume locale={locale} />
      <Business locale={locale} />
      <Price locale={locale} />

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
        <div className="divide-y divide-border border-y border-border">
          {allFeatures(locale)
            .filter(({ id }) => ASKED_FIRST.includes(id))
            .map(({ id, title, question, answer }) => (
              <Disclosure key={id} title={title} note={question}>
                {answer}
              </Disclosure>
            ))}
        </div>
      </section>
      <StartHint locale={locale} />
    </>
  );
}
