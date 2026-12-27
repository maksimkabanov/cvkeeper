import { locales, type Locale } from "@repo/i18n";
import { allFeatures } from "../content/features";
import { resources } from "./i18n";
import { SITE_NAME, SITE_URL } from "./site";

/** The product, for https://schema.org/WebApplication. */
export const productJsonLd = (locale: Locale) => ({
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: SITE_NAME,
  url: `${SITE_URL}/${locale}`,
  description: resources[locale].about.intro,
  applicationCategory: "BusinessApplication",
  operatingSystem: "Any",
  browserRequirements: "Requires JavaScript",
  inLanguage: locales,
  offers: { "@type": "Offer", price: 0, priceCurrency: "EUR" },
  featureList: resources[locale].about.facts.items.map(
    ({ label, value }) => `${label}: ${value}`,
  ),
});

/** Where an inner page is on the site: search engines show it in place of the address. */
export const breadcrumbJsonLd = (
  locale: Locale,
  page: "about" | "templates" | "tailoring" | "business" | "faq",
  /** A page under it. */
  child?: { name: string; path: string },
) => ({
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: [
    { name: resources[locale].nav.home, item: `${SITE_URL}/${locale}` },
    {
      name: resources[locale].nav[page],
      item: `${SITE_URL}/${locale}/${page}`,
    },
    ...(child
      ? [
          {
            name: child.name,
            item: `${SITE_URL}/${locale}/${page}/${child.path}`,
          },
        ]
      : []),
  ].map((entry, index) => ({
    "@type": "ListItem",
    position: index + 1,
    ...entry,
  })),
});

export const faqJsonLd = (locale: Locale) => ({
  "@context": "https://schema.org",
  "@type": "FAQPage",
  inLanguage: locale,
  mainEntity: allFeatures(locale).map(({ question, answer }) => ({
    "@type": "Question",
    name: question,
    acceptedAnswer: { "@type": "Answer", text: answer },
  })),
});
