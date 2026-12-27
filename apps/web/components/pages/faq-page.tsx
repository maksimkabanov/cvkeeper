import { type Locale } from "@repo/i18n";
import { featureGroups } from "../../content/features";
import { resources } from "../../lib/i18n";
import { breadcrumbJsonLd, faqJsonLd } from "../../lib/structured-data";
import { ContactText } from "../contact-text";
import { FeatureSearch } from "../feature-search";
import { JsonLd } from "../json-ld";
import { PageIntro } from "../page-intro";
import { StartHint } from "../start-hint";

/** Everything the product can do, with a search (`content/features`). */
export function FaqPage({ locale }: { locale: Locale }) {
  const { title, subtitle, ...texts } = resources[locale].faq;

  return (
    <>
      <JsonLd data={faqJsonLd(locale)} />
      <JsonLd data={breadcrumbJsonLd(locale, "faq")} />
      <PageIntro title={title}>
        <ContactText text={subtitle} />
      </PageIntro>
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
        <FeatureSearch groups={featureGroups(locale)} texts={texts} />
      </div>
      <StartHint locale={locale} />
    </>
  );
}
