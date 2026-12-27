import { type Locale } from "@repo/i18n";
import { resources } from "../../lib/i18n";
import { breadcrumbJsonLd } from "../../lib/structured-data";
import {
  TEMPLATE_IDS,
  type ShotColor,
  type TemplateId,
} from "../../lib/template-shots";
import { JsonLd } from "../json-ld";
import { PageIntro } from "../page-intro";
import { TemplateShowcase } from "../template-showcase";
import { StartHint } from "../start-hint";

/** The default colours of the templates themselves. */
const INITIAL_COLORS: Record<TemplateId, ShotColor> = {
  highlight: "teal",
  classic: "slate",
  simple: "slate",
  timeline: "indigo",
  banner: "slate",
};

export function TemplatesPage({ locale }: { locale: Locale }) {
  const { templates, home } = resources[locale];

  return (
    <>
      <JsonLd data={breadcrumbJsonLd(locale, "templates")} />
      <PageIntro title={templates.title}>{templates.intro}</PageIntro>
      <div className="mx-auto max-w-6xl px-4 sm:px-6 [&>section:first-child]:border-t-0">
        {TEMPLATE_IDS.map((template) => (
          <TemplateShowcase
            key={template}
            locale={locale}
            template={template}
            {...templates.items[template]}
            initialColor={INITIAL_COLORS[template]}
            colorLabel={templates.choose}
            colorNames={templates.colors}
            imageAlt={home.hero.imageAlt.replace(
              "{template}",
              templates.items[template].name,
            )}
          />
        ))}
      </div>
      <section className="border-t border-border">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:py-16 sm:px-6">
          <h2 className="text-3xl font-semibold tracking-[-0.03em]">
            {templates.common.title}
          </h2>
          <ul className="mt-8 grid gap-x-10 gap-y-6 sm:grid-cols-2 lg:grid-cols-4">
            {templates.common.items.map((item) => (
              <li
                key={item}
                className="border-t-2 border-primary pt-4 leading-relaxed"
              >
                {item}
              </li>
            ))}
          </ul>
        </div>
      </section>
      <StartHint locale={locale} />
    </>
  );
}
