import { Fragment } from "react";
import type { Metadata } from "next";
import { defaultLocale, isLocale, type Locale } from "@repo/i18n";
import { getRawTranslations, getTranslations } from "../../lib/i18n";
import { CONTACT_EMAIL, LEGAL_UPDATED, SITE_OWNER } from "../../lib/legal";

/** Namespace of the text in the locale files. */
export type LegalDocument = "privacy" | "terms";

type Section = { title: string; paragraphs: string[]; items: string[] };

type Params = Promise<{ locale: string }>;

async function localeOf(params: Params): Promise<Locale> {
  const { locale } = await params;
  return isLocale(locale) ? locale : defaultLocale;
}

export async function legalMetadata(
  document: LegalDocument,
  params: Params,
): Promise<Metadata> {
  const t = getTranslations({
    locale: await localeOf(params),
    namespace: document,
  });
  return {
    title: `${t("title")} — CVKeeper`,
    description: t("description"),
  };
}

/** A paragraph with `{owner}` filled in and `{email}` as a link. */
function LegalText({ text }: { text: string }) {
  return text
    .replace("{owner}", SITE_OWNER)
    .split("{email}")
    .map((part, index) => (
      <Fragment key={index}>
        {index > 0 && (
          <a
            href={`mailto:${CONTACT_EMAIL}`}
            className="text-foreground underline underline-offset-4"
          >
            {CONTACT_EMAIL}
          </a>
        )}
        {part}
      </Fragment>
    ));
}

/** The privacy policy or the terms, from the locale files. */
export async function LegalPage({
  document,
  params,
}: {
  document: LegalDocument;
  params: Params;
}) {
  const locale = await localeOf(params);
  const t = getTranslations({ locale, namespace: document });
  const tLegal = getTranslations({ locale, namespace: "legal" });
  const sections = getRawTranslations({ locale, namespace: document })(
    "sections",
  ) as Section[];
  const updated = new Intl.DateTimeFormat(locale, {
    dateStyle: "long",
    timeZone: "UTC",
  }).format(new Date(LEGAL_UPDATED));

  return (
    <article className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-20">
      <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
        {t("title")}
      </h1>
      <p className="mt-4 text-lg text-muted-foreground">{t("description")}</p>
      <p className="mt-2 text-sm text-muted-foreground">
        {tLegal("updated").replace("{date}", updated)}
      </p>

      {sections.map(({ title, paragraphs, items }) => {
        // The last paragraph of several closes the section, after the list; the ones before it introduce the list.
        const leading = Math.max(1, paragraphs.length - 1);
        return (
          <section
            key={title}
            className="mt-10 space-y-3 leading-relaxed text-muted-foreground"
          >
            <h2 className="text-xl font-semibold text-foreground">{title}</h2>
            {paragraphs.slice(0, leading).map((text) => (
              <p key={text}>
                <LegalText text={text} />
              </p>
            ))}
            {items.length > 0 && (
              <ul className="list-disc space-y-2 pl-5">
                {items.map((text) => (
                  <li key={text}>
                    <LegalText text={text} />
                  </li>
                ))}
              </ul>
            )}
            {paragraphs.slice(leading).map((text) => (
              <p key={text}>
                <LegalText text={text} />
              </p>
            ))}
          </section>
        );
      })}
    </article>
  );
}
