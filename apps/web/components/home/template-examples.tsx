import Link from "next/link";
import { type Locale } from "@repo/i18n";
import { getLocalizedHref } from "@repo/ui/lib/utils";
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
    <section className="mx-auto grid max-w-6xl items-center gap-8 border-t border-border px-4 py-10 sm:px-6 sm:py-14 lg:grid-cols-[1fr_1.4fr] lg:gap-16">
      <div>
        <h2 className="text-3xl font-semibold tracking-[-0.03em] sm:text-4xl">
          {home.look.title}
        </h2>
        <p className="mt-4 max-w-2xl text-lg leading-relaxed text-muted-foreground">
          {home.look.text}
        </p>
        <Link
          href={getLocalizedHref("templates", locale)}
          className="mt-6 inline-block font-medium text-primary underline underline-offset-4"
        >
          {home.look.all}
        </Link>
      </div>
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
    </section>
  );
}
