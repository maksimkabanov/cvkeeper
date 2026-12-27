import type { Locale } from "@repo/i18n";
import { allFeatures } from "../content/features";
import { resources } from "./i18n";

/** The features the home page shows, in the order of its list and of the sections under it. */
const HOME_FUNCTIONS = [
  "tailor",
  "pdf-import",
  "versions",
  "share",
  "find-and-replace",
  "templates",
] as const;
export type HomeFunctionId = (typeof HOME_FUNCTIONS)[number];

/** The same for the page for companies. */
const BUSINESS_FUNCTIONS = [
  "company-anonymous",
  "company-style",
  "company-upload",
  "company-tailor",
  "company-offers",
  "company-approvals",
] as const;
export type BusinessFunctionId = (typeof BUSINESS_FUNCTIONS)[number];

/** Titles and questions are those of `content/features`, the short texts are of the page. */
function functionsOf<Id extends string>(
  locale: Locale,
  ids: readonly Id[],
  texts: Record<Id, { note: string; text: string }>,
) {
  const features = allFeatures(locale);

  return ids.map((id) => {
    const { title, question, more } = features.find(
      (feature) => feature.id === id,
    )!;
    return {
      id,
      title,
      question,
      ...texts[id],
      more: more ?? `/${locale}/faq#${id}`,
    };
  });
}

export type ShownFunction<Id extends string = string> = ReturnType<
  typeof functionsOf<Id>
>[number];

export const homeFunctions = (locale: Locale) =>
  functionsOf(locale, HOME_FUNCTIONS, resources[locale].home.functions);

export const businessFunctions = (locale: Locale) =>
  functionsOf(locale, BUSINESS_FUNCTIONS, resources[locale].business.functions);
