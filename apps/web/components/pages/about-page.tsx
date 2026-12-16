import { type Locale } from "@repo/i18n";
import { resources } from "../../lib/i18n";
import { CallToAction } from "../call-to-action";
import { PageIntro } from "../page-intro";

export function AboutPage({ locale }: { locale: Locale }) {
  const { about } = resources[locale];

  return (
    <>
      <PageIntro title={about.title}>{about.intro}</PageIntro>
      <div className="mx-auto max-w-6xl px-4 pt-6 sm:px-6 sm:pt-10">
        {about.blocks.map(({ title, text }) => (
          <section
            key={title}
            className="grid gap-4 border-b border-border py-12 sm:py-16 md:grid-cols-2 md:gap-16"
          >
            <h2 className="text-2xl font-semibold tracking-[-0.02em] sm:text-3xl">
              {title}
            </h2>
            <p className="text-lg leading-relaxed text-muted-foreground">
              {text}
            </p>
          </section>
        ))}
      </div>
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
        <h2 className="text-3xl font-semibold tracking-[-0.03em] sm:text-4xl">
          {about.principlesTitle}
        </h2>
        <ul className="mt-10 grid gap-5 md:grid-cols-3">
          {about.principles.map(({ title, text }) => (
            <li key={title} className="rounded-3xl bg-mist p-7">
              <h3 className="text-xl font-semibold tracking-tight">{title}</h3>
              <p className="mt-3 leading-relaxed text-muted-foreground">
                {text}
              </p>
            </li>
          ))}
        </ul>
      </section>
      <CallToAction locale={locale} />
    </>
  );
}
