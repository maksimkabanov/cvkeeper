import { type Locale } from "@repo/i18n";
import { resources } from "../../lib/i18n";
import { CONTACT_EMAIL } from "../../lib/legal";
import { FaqList } from "../faq-list";
import { PageIntro } from "../page-intro";

export function FaqPage({ locale }: { locale: Locale }) {
  const { faq } = resources[locale];
  const [before, after] = faq.subtitle.split("{email}");

  return (
    <>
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
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
        <FaqList items={faq.items} />
      </div>
    </>
  );
}
