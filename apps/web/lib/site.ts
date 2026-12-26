import type { Metadata } from "next";
import { defaultLocale, isLocale, locales, type Locale } from "@repo/i18n";
import { getWorkspacePath } from "@repo/ui/lib/utils";
import socialEn from "../assets/social/en.jpg";
import socialEs from "../assets/social/es.jpg";
import socialFr from "../assets/social/fr.jpg";
import socialPt from "../assets/social/pt.jpg";
import socialRu from "../assets/social/ru.jpg";
import { getTranslations, resources } from "./i18n";
import { readSharedPreview } from "./shared-preview";

/** Public address of the site, for links that must be absolute. */
export const SITE_URL = "https://cvkeeper.maxkab.com";
export const SITE_NAME = "cvkeeper";

/** Pages of the site without the locale, in the order of the sitemap. */
export const SITE_PAGES = [
  "",
  "/templates",
  "/tailoring",
  "/business",
  "/about",
  "/faq",
  "/privacy",
  "/terms",
] as const;
export type SitePage = (typeof SITE_PAGES)[number];

const SOCIAL_IMAGES = {
  en: socialEn,
  es: socialEs,
  fr: socialFr,
  pt: socialPt,
  ru: socialRu,
};
const OG_LOCALES: Record<Locale, string> = {
  en: "en_US",
  es: "es_ES",
  fr: "fr_FR",
  pt: "pt_BR",
  ru: "ru_RU",
};

export type LocaleParams = Promise<{ locale: string }>;

export async function localeOf(params: LocaleParams): Promise<Locale> {
  const { locale } = await params;
  return isLocale(locale) ? locale : defaultLocale;
}

/** Where "Sign in" leads; who is signed in already gets to the profiles. */
export const signInPath = (locale: Locale) =>
  getWorkspacePath(locale, "/login");

/** Where "Create a resume" leads: the sign-up form; who is signed in already gets to the profiles. */
export const signUpPath = (locale: Locale) =>
  getWorkspacePath(locale, "/register");

/** The addresses of a page in every language, for `hreflang`. The one without a language leads to the visitor's. */
export function alternateUrls(page: SitePage): Record<string, string> {
  return {
    ...Object.fromEntries(
      locales.map((locale) => [locale, `${SITE_URL}/${locale}${page}`]),
    ),
    "x-default": `${SITE_URL}${page || "/"}`,
  };
}

/** Title, description, links between languages and the sharing card of a page. */
export function pageMetadata(
  locale: Locale,
  page: SitePage,
  { title, description }: { title: string; description: string },
): Metadata {
  const t = getTranslations({ locale, namespace: "meta" });
  // The home page's title names the site already.
  const fullTitle = page === "" ? title : `${title} | ${SITE_NAME}`;
  const url = `${SITE_URL}/${locale}${page}`;
  const { src, width, height } = SOCIAL_IMAGES[locale];
  const image = { url: src, width, height, alt: t("socialAlt") };

  return {
    title: fullTitle,
    description,
    alternates: { canonical: url, languages: alternateUrls(page) },
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      title: fullTitle,
      description,
      url,
      locale: OG_LOCALES[locale],
      alternateLocale: locales
        .filter((other) => other !== locale)
        .map((other) => OG_LOCALES[other]),
      images: [image],
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description,
      images: [image],
    },
  };
}

/**
 * The page of a shared resume. The preview of its link says in short who the resume is about when anyone may open it;
 * otherwise it is the same for all and tells nothing.
 */
export async function sharedResumeMetadata(
  params: LocaleParams,
): Promise<Metadata> {
  const locale = await localeOf(params);
  const { shared } = resources[locale];
  const resume = await readSharedPreview();
  const { src, width, height } = SOCIAL_IMAGES[locale];
  const title =
    [resume?.name, resume?.label].filter(Boolean).join(", ") || shared.title;
  const card = {
    title: `${title} | ${SITE_NAME}`,
    description: resume?.about || shared.description,
    images: [
      resume
        ? { url: resume.card, width: 1200, height: 630, alt: title }
        : { url: src, width, height, alt: SITE_NAME },
    ],
  };
  return {
    title: card.title,
    description: card.description,
    robots: { index: false, follow: false },
    openGraph: { type: "website", siteName: SITE_NAME, ...card },
    twitter: { card: "summary_large_image", ...card },
  };
}

/** The page of an offer: its link preview tells nothing of the offer or the company. */
export async function sharedOfferMetadata(
  params: LocaleParams,
): Promise<Metadata> {
  const locale = await localeOf(params);
  const { title, description } = resources[locale].offer;
  const { src, width, height } = SOCIAL_IMAGES[locale];
  const card = {
    title: `${title} | ${SITE_NAME}`,
    description,
    images: [{ url: src, width, height, alt: SITE_NAME }],
  };
  return {
    title: card.title,
    description,
    robots: { index: false, follow: false },
    openGraph: { type: "website", siteName: SITE_NAME, ...card },
    twitter: { card: "summary_large_image", ...card },
  };
}

/** `generateMetadata` of a page whose texts are in `meta.<name>`. */
export async function siteMetadata(
  params: LocaleParams,
  page: SitePage,
  name: "home" | "templates" | "tailoring" | "business" | "about" | "faq",
): Promise<Metadata> {
  const locale = await localeOf(params);
  const t = getTranslations({ locale, namespace: `meta.${name}` });
  return pageMetadata(locale, page, {
    title: t("title"),
    description: t("description"),
  });
}
