import type { Locale } from "@repo/i18n";
import aiHonesty from "./ai-honesty.json";
import ats from "./ats.json";
import companyAnonymous from "./company-anonymous.json";
import companyApprovals from "./company-approvals.json";
import companyOffers from "./company-offers.json";
import companyStart from "./company-start.json";
import companyStyle from "./company-style.json";
import companyTailor from "./company-tailor.json";
import companyUpload from "./company-upload.json";
import coverLetter from "./cover-letter.json";
import editOnPage from "./edit-on-page.json";
import findAndReplace from "./find-and-replace.json";
import free from "./free.json";
import fromScratch from "./from-scratch.json";
import languages from "./languages.json";
import linkPrivacy from "./link-privacy.json";
import linkedin from "./linkedin.json";
import myExperience from "./my-experience.json";
import mySkills from "./my-skills.json";
import notYet from "./not-yet.json";
import pdfImport from "./pdf-import.json";
import pdf from "./pdf.json";
import photo from "./photo.json";
import profile from "./profile.json";
import share from "./share.json";
import tailor from "./tailor.json";
import templates from "./templates.json";
import vacancies from "./vacancies.json";
import versions from "./versions.json";
import yourData from "./your-data.json";

/** What a file of this folder holds: one feature in every language. */
type FeatureFile = Record<
  Locale,
  {
    /** What it does, as an action. */
    title: string;
    question: string;
    answer: string;
    /** Other words people may look for. Only the search uses them, no page shows them. */
    search: string;
  }
> & {
  /** Where the site tells more: a path without the locale. */
  more?: string;
};

type FeatureGroup = {
  title: Record<Locale, string>;
  /** By their ids, which are their addresses (`/faq#tailor`) and must not change. */
  features: Record<string, FeatureFile>;
};

/** In the order of the page. */
const GROUPS: FeatureGroup[] = [
  {
    title: { en: "For a vacancy", es: "Para una oferta", ru: "Под вакансию" },
    features: {
      tailor,
      "cover-letter": coverLetter,
      vacancies,
      versions,
      "find-and-replace": findAndReplace,
      "ai-honesty": aiHonesty,
    },
  },
  {
    title: {
      en: "Fill in a resume",
      es: "Rellenar el currículum",
      ru: "Заполнить резюме",
    },
    features: {
      "pdf-import": pdfImport,
      linkedin,
      "from-scratch": fromScratch,
      "edit-on-page": editOnPage,
      profile,
      "my-experience": myExperience,
      "my-skills": mySkills,
    },
  },
  {
    title: { en: "The look", es: "El aspecto", ru: "Внешний вид" },
    features: { templates, photo, languages },
  },
  {
    title: { en: "Send it", es: "Enviarlo", ru: "Отправить" },
    features: { share, "link-privacy": linkPrivacy, pdf, ats },
  },
  {
    title: {
      en: "Price and your data",
      es: "Precio y tus datos",
      ru: "Цена и ваши данные",
    },
    features: { free, "your-data": yourData, "not-yet": notYet },
  },
  {
    title: {
      en: "For outsourcing companies",
      es: "Para empresas de outsourcing",
      ru: "Для аутсорс-компаний",
    },
    features: {
      "company-start": companyStart,
      "company-anonymous": companyAnonymous,
      "company-style": companyStyle,
      "company-upload": companyUpload,
      "company-tailor": companyTailor,
      "company-offers": companyOffers,
      "company-approvals": companyApprovals,
    },
  },
];

/** The groups with their features in one language. */
export const featureGroups = (locale: Locale) =>
  GROUPS.map(({ title, features }) => ({
    title: title[locale],
    features: Object.entries(features).map(([id, { more, ...texts }]) => ({
      id,
      more: more && `/${locale}/${more}`,
      ...texts[locale],
    })),
  }));

export const allFeatures = (locale: Locale) =>
  featureGroups(locale).flatMap(({ features }) => features);

export type Feature = ReturnType<typeof allFeatures>[number];
