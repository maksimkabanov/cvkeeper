import { defaultLocale } from "@repo/i18n";
import { allFeatures } from "../../content/features";
import { resources } from "../../lib/i18n";
import { CONTACT_EMAIL, SITE_OWNER } from "../../lib/legal";
import { SITE_NAME, SITE_URL } from "../../lib/site";

export const dynamic = "force-static";

/** The site as one Markdown text for AI assistants (https://llmstxt.org), from the texts of the pages. */
export function GET() {
  const { about, faq, templates, tailoring, business, nav, footer } =
    resources[defaultLocale];
  const link = (page: string, title: string, note: string) =>
    `- [${title}](${SITE_URL}/${defaultLocale}${page}): ${note}`;
  const { meta } = resources[defaultLocale];

  const parts = [
    `# ${SITE_NAME}`,
    `> ${about.intro}`,
    `## ${about.facts.title}`,
    about.facts.items
      .map(({ label, value }) => `- ${label}: ${value}`)
      .join("\n"),
    ...about.blocks.flatMap(({ title, paragraphs }) => [
      `## ${title}`,
      ...paragraphs,
    ]),
    `## ${about.compare.title}`,
    about.compare.rows
      .map(
        (row) =>
          `- ${row.label}. ${about.compare.document}: ${row.document}. ${SITE_NAME}: ${row.cvkeeper}.`,
      )
      .join("\n"),
    `## ${about.fit.title}`,
    ...about.fit.groups.flatMap(({ title, items }) => [
      `${title}:`,
      items.map((item) => `- ${item}`).join("\n"),
    ]),
    `## ${about.business.title}`,
    ...about.business.paragraphs,
    `## ${about.contact.title}`,
    ...about.contact.paragraphs.map((text) =>
      text.replace("{owner}", SITE_OWNER).replace("{email}", CONTACT_EMAIL),
    ),
    `## ${templates.title}`,
    Object.values(templates.items)
      .map(({ name, text }) => `- ${name}: ${text}`)
      .join("\n"),
    `## ${tailoring.steps.title}`,
    tailoring.steps.items
      .map(({ title, text }, index) => `${index + 1}. ${title}. ${text}`)
      .join("\n"),
    `## ${meta.business.title}`,
    business.intro,
    business.story.steps
      .map(({ title, text }, index) => `${index + 1}. ${title}. ${text}`)
      .join("\n"),
    [...business.ready.items, ...business.start.items]
      .map(({ title, text }) => `- ${title}: ${text}`)
      .join("\n"),
    ...business.features.sections.flatMap(({ title, text, points }) => [
      `### ${title}`,
      ...text,
      points.map((point) => `- ${point}`).join("\n"),
    ]),
    `### ${business.features.notYet}`,
    business.notYet.items.map((item) => `- ${item}`).join("\n"),
    `${business.notYet.title} ${business.notYet.text}`,
    ...business.faq.items.flatMap(({ question, answer }) => [
      `### ${question}`,
      answer,
    ]),
    `## ${faq.title}`,
    ...allFeatures(defaultLocale).flatMap(({ title, question, answer }) => [
      `### ${title}`,
      `${question} ${answer}`,
    ]),
    "## Pages",
    [
      link("", SITE_NAME, meta.home.description),
      link("/about", nav.about, meta.about.description),
      link("/templates", nav.templates, meta.templates.description),
      link("/tailoring", tailoring.title, meta.tailoring.description),
      link("/business", nav.business, meta.business.description),
      link(
        "/business/features",
        business.features.nav,
        meta.businessFeatures.description,
      ),
      link("/faq", nav.faq, meta.faq.description),
      `- [${footer.privacy}](${SITE_URL}/${defaultLocale}/privacy)`,
      `- [${footer.terms}](${SITE_URL}/${defaultLocale}/terms)`,
    ].join("\n"),
  ];

  return new Response(`${parts.join("\n\n")}\n`, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
