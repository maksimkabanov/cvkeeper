import Link from "next/link";
import { type Locale } from "@repo/i18n";
import { getLocalizedHref } from "@repo/ui/lib/utils";
import { resources } from "../../lib/i18n";
import { breadcrumbJsonLd, productJsonLd } from "../../lib/structured-data";
import { Comparison } from "../comparison";
import { ContactText } from "../contact-text";
import { JsonLd } from "../json-ld";
import { PageIntro } from "../page-intro";

type Section = { id: string; title: string; content: React.ReactNode };

function Paragraphs({ items }: { items: string[] }) {
  return items.map((text) => (
    <p key={text} className="mt-4">
      <ContactText text={text} />
    </p>
  ));
}

/**
 * Why to use the product, as an article: for visitors, search engines, AI assistants and investors. Every section has an
 * address of its own (`/about#ats`), the same in every language, and the contents at its side link to them.
 */
export function AboutPage({ locale }: { locale: Locale }) {
  const { about, nav } = resources[locale];
  const { compare, fit, business, facts, contact } = about;

  const sections: Section[] = [
    ...about.blocks.map(({ id, title, paragraphs }) => ({
      id,
      title,
      content: <Paragraphs items={paragraphs} />,
    })),
    {
      id: "comparison",
      title: compare.title,
      content: <Comparison locale={locale} />,
    },
    {
      id: "who-it-suits",
      title: fit.title,
      content: fit.groups.map(({ title, items }) => (
        <div key={title} className="mt-5">
          <h3 className="font-semibold text-foreground">{title}</h3>
          <ul className="mt-2 list-disc space-y-1.5 pl-5 marker:text-primary">
            {items.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      )),
    },
    {
      id: "principles",
      title: about.principlesTitle,
      content: about.principles.map(({ title, text }) => (
        <div key={title} className="mt-5">
          <h3 className="font-semibold text-foreground">{title}</h3>
          <p className="mt-1">{text}</p>
        </div>
      )),
    },
    {
      id: "business",
      title: business.title,
      content: <Paragraphs items={business.paragraphs} />,
    },
    {
      id: "facts",
      title: facts.title,
      content: (
        <>
          <dl className="mt-5 divide-y divide-border border-y border-border">
            {facts.items.map(({ label, value }) => (
              <div
                key={label}
                className="grid gap-x-6 py-3 sm:grid-cols-[1fr_2fr]"
              >
                <dt>{label}</dt>
                <dd className="font-medium text-foreground">{value}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-5 flex flex-wrap gap-x-8 gap-y-2">
            {[
              { page: "templates", label: nav.templates },
              { page: "faq", label: facts.more },
            ].map(({ page, label }) => (
              <Link
                key={page}
                href={getLocalizedHref(page, locale)}
                className="font-medium text-primary underline underline-offset-4"
              >
                {label}
              </Link>
            ))}
          </p>
        </>
      ),
    },
    {
      id: "contact",
      title: contact.title,
      content: <Paragraphs items={contact.paragraphs} />,
    },
  ];

  return (
    <>
      <JsonLd data={productJsonLd(locale)} />
      <JsonLd data={breadcrumbJsonLd(locale, "about")} />
      <PageIntro title={about.title}>{about.intro}</PageIntro>
      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-8 px-4 py-10 sm:px-6 sm:py-14 lg:grid-cols-[17rem_1fr] lg:gap-16">
        <nav
          aria-label={about.contents}
          className="self-start rounded-2xl bg-mist p-5 lg:sticky lg:top-24"
        >
          <p className="text-sm font-semibold">{about.contents}</p>
          <ol className="mt-3 space-y-2 text-sm leading-snug">
            {sections.map(({ id, title }) => (
              <li key={id}>
                <a
                  href={`#${id}`}
                  className="text-muted-foreground transition-colors hover:text-primary"
                >
                  {title}
                </a>
              </li>
            ))}
          </ol>
        </nav>
        <article className="min-w-0 space-y-12">
          {sections.map(({ id, title, content }) => (
            <section
              key={id}
              id={id}
              className="text-lg leading-relaxed text-muted-foreground"
            >
              <h2 className="text-2xl font-semibold tracking-[-0.02em] text-foreground sm:text-3xl">
                {title}
              </h2>
              {content}
            </section>
          ))}
        </article>
      </div>
    </>
  );
}
