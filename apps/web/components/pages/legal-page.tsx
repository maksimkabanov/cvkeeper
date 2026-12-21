import type { Metadata } from "next";
import { getRawTranslations, getTranslations } from "../../lib/i18n";
import { LEGAL_UPDATED } from "../../lib/legal";
import { ContactText } from "../contact-text";
import { localeOf, pageMetadata, type LocaleParams } from "../../lib/site";

/** Namespace of the text in the locale files. */
export type LegalDocument = "privacy" | "terms";

type Section = { title: string; paragraphs: string[]; items: string[] };

export async function legalMetadata(
  document: LegalDocument,
  params: LocaleParams,
): Promise<Metadata> {
  const locale = await localeOf(params);
  const t = getTranslations({ locale, namespace: document });
  return pageMetadata(locale, `/${document}`, {
    title: t("title"),
    description: t("description"),
  });
}

/** The privacy policy or the terms, from the locale files. */
export async function LegalPage({
  document,
  params,
}: {
  document: LegalDocument;
  params: LocaleParams;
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
                <ContactText text={text} />
              </p>
            ))}
            {items.length > 0 && (
              <ul className="list-disc space-y-2 pl-5">
                {items.map((text) => (
                  <li key={text}>
                    <ContactText text={text} />
                  </li>
                ))}
              </ul>
            )}
            {paragraphs.slice(leading).map((text) => (
              <p key={text}>
                <ContactText text={text} />
              </p>
            ))}
          </section>
        );
      })}
    </article>
  );
}
