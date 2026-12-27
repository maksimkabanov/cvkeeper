import { type Locale } from "@repo/i18n";
import { resources } from "../../lib/i18n";
import {
  templateShot,
  type ShotColor,
  type TemplateId,
} from "../../lib/template-shots";
import { ResumeSheet } from "../resume-sheet";

/** Templates as different from each other as they get. */
const EXAMPLES: { template: TemplateId; color: ShotColor }[] = [
  { template: "classic", color: "indigo" },
  { template: "timeline", color: "teal" },
  { template: "banner", color: "slate" },
];

/** The same resume in a few templates. All of them, with their colours, are on the templates page. */
export function TemplateExamples({ locale }: { locale: Locale }) {
  const { home, templates } = resources[locale];

  return (
    <ul className="grid grid-cols-3 gap-3 sm:gap-6">
      {EXAMPLES.map(({ template, color }) => (
        <li key={template}>
          <ResumeSheet
            image={templateShot(locale, template, color)}
            alt={home.hero.imageAlt.replace(
              "{template}",
              templates.items[template].name,
            )}
            className="w-full"
          />
          <p className="mt-3 text-center text-sm font-medium">
            {templates.items[template].name}
          </p>
        </li>
      ))}
    </ul>
  );
}
