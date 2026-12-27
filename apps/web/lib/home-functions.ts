import type { Locale } from "@repo/i18n";
import { allFeatures } from "../content/features";
import { resources } from "./i18n";

/** The features the home page shows, in the order of its list and of the sections under it. */
export const HOME_FUNCTIONS = [
  "tailor",
  "pdf-import",
  "versions",
  "share",
  "find-and-replace",
  "templates",
] as const;
export type HomeFunctionId = (typeof HOME_FUNCTIONS)[number];

/** Their titles and questions are those of `content/features`, the short texts are of the home page. */
export function homeFunctions(locale: Locale) {
  const features = allFeatures(locale);
  const { functions } = resources[locale].home;

  return HOME_FUNCTIONS.map((id) => {
    const { title, question, more } = features.find(
      (feature) => feature.id === id,
    )!;
    return {
      id,
      title,
      question,
      ...functions[id],
      more: more ?? `/${locale}/faq#${id}`,
    };
  });
}
