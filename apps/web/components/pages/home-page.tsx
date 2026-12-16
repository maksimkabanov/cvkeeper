import Link from "next/link";
import { type Locale } from "@repo/i18n";
import { getLocalizedHref } from "@repo/ui/lib/utils";
import { resources } from "../../lib/i18n";
import { CallToAction } from "../call-to-action";
import { FaqList } from "../faq-list";
import { Features } from "../home/features";
import { Hero } from "../home/hero";
import { Steps } from "../home/steps";
import { TemplateDemo } from "../home/template-demo";

/** How many of the questions the home page shows. */
const FAQ_COUNT = 5;

export function HomePage({ locale }: { locale: Locale }) {
  const { home, templates, faq } = resources[locale];
  const { classic, highlight, simple } = templates.items;

  return (
    <>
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
      <Steps locale={locale} />
      <Features locale={locale} />

      <section className="bg-pine text-white">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-28">
          <div className="grid gap-x-16 gap-y-6 lg:grid-cols-2">
            <h2 className="text-3xl font-semibold tracking-[-0.03em] sm:text-5xl">
              {home.data.title}
            </h2>
            <div className="text-lg leading-relaxed text-white/75">
              <p>{home.data.text}</p>
              <Link
                href={getLocalizedHref("privacy", locale)}
                className="mt-4 inline-block font-medium text-white underline decoration-white/40 underline-offset-4 hover:decoration-white"
              >
                {home.data.link}
              </Link>
            </div>
          </div>
          <dl className="mt-16 grid gap-10 md:grid-cols-3">
            {home.data.items.map(({ title, text }) => (
              <div key={title} className="border-t border-white/20 pt-6">
                <dt className="text-xl font-semibold tracking-tight">
                  {title}
                </dt>
                <dd className="mt-2 leading-relaxed text-white/75">{text}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl gap-10 px-4 py-20 sm:px-6 sm:py-28 lg:grid-cols-[1fr_2fr]">
        <div>
          <h2 className="text-3xl font-semibold tracking-[-0.03em] sm:text-4xl">
            {home.faq.title}
          </h2>
          <Link
            href={getLocalizedHref("faq", locale)}
            className="mt-4 inline-block font-medium text-primary underline underline-offset-4"
          >
            {home.faq.more}
          </Link>
        </div>
        <FaqList items={faq.items.slice(0, FAQ_COUNT)} />
      </section>

      <CallToAction locale={locale} />
    </>
  );
}
