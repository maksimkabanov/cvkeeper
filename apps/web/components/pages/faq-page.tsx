import { type Locale } from "@repo/i18n";
import { resources } from "../../lib/i18n";
import { CONTACT_EMAIL } from "../../lib/legal";
import { breadcrumbJsonLd, faqJsonLd } from "../../lib/structured-data";
import { FaqList } from "../faq-list";
import { JsonLd } from "../json-ld";
import { PageIntro } from "../page-intro";

export function FaqPage({ locale }: { locale: Locale }) {
  const { faq } = resources[locale];
  const [before, after] = faq.subtitle.split("{email}");

  return (
    <>
      <JsonLd data={faqJsonLd(locale)} />
      <JsonLd data={breadcrumbJsonLd(locale, "faq")} />
      <PageIntro title={faq.title}>
        {before}
        <a
          href={`mailto:${CONTACT_EMAIL}`}
          className="text-foreground underline underline-offset-4"
        >
          {CONTACT_EMAIL}
        </a>
        {after}
      </PageIntro>
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
        <FaqList items={faq.items} />
      </div>
    </>
  );
}
