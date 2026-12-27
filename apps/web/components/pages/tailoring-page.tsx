import Link from "next/link";
import { CircleCheck, CircleHelp, Eye } from "lucide-react";
import { type Locale } from "@repo/i18n";
import { getLocalizedHref } from "@repo/ui/lib/utils";
import { resources } from "../../lib/i18n";
import { breadcrumbJsonLd } from "../../lib/structured-data";
import { JsonLd } from "../json-ld";
import { PageIntro } from "../page-intro";
import { SuggestedEdit } from "../suggested-edit";
import { StartHint } from "../start-hint";

const STATUS_ICONS = { SHOWN: CircleCheck, HIDDEN: Eye, MISSING: CircleHelp };

function Heading({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="text-2xl font-semibold tracking-[-0.02em] sm:text-3xl">
      {children}
    </h2>
  );
}

function Text({ children }: { children: React.ReactNode }) {
  return (
    <p className="mt-4 max-w-3xl text-lg leading-relaxed text-muted-foreground">
      {children}
    </p>
  );
}

/** How to fit a resume to a vacancy: an example of what the app suggests, then advice that works without the app too. */
export function TailoringPage({ locale }: { locale: Locale }) {
  const { tailoring, home } = resources[locale];
  const { example, edits, missing, steps, same } = tailoring;

  return (
    <>
      <JsonLd data={breadcrumbJsonLd(locale, "tailoring")} />
      <PageIntro title={tailoring.title}>{tailoring.intro}</PageIntro>
      <div className="mx-auto max-w-6xl space-y-14 px-4 py-10 sm:px-6 sm:py-14">
        <section>
          <Heading>{example.title}</Heading>
          <Text>{example.text}</Text>
          <h3 className="mt-7 font-semibold">{example.asks}</h3>
          <ul className="mt-3 divide-y divide-border border-y border-border">
            {example.requirements.map(({ status, label, text, note }) => {
              const Icon = STATUS_ICONS[status as keyof typeof STATUS_ICONS];
              return (
                <li
                  key={text}
                  className="grid gap-x-6 gap-y-1 py-4 md:grid-cols-[1fr_1fr_1.4fr]"
                >
                  <span className="font-semibold">{text}</span>
                  <span className="flex items-center gap-2 font-medium text-primary">
                    <Icon className="size-4 shrink-0" aria-hidden />
                    {label}
                  </span>
                  <span className="text-muted-foreground">{note}</span>
                </li>
              );
            })}
          </ul>
        </section>

        <section>
          <Heading>{edits.title}</Heading>
          <Text>{edits.text}</Text>
          <div className="mt-7 grid items-start gap-5 rounded-3xl bg-mist p-5 sm:p-8 lg:grid-cols-2">
            {[home.tailoring.mock, edits.second].map((texts) => (
              <SuggestedEdit key={texts.after} texts={texts} labels={edits} />
            ))}
          </div>
        </section>

        <section>
          <Heading>{missing.title}</Heading>
          <Text>{missing.text}</Text>
        </section>

        <section>
          <Heading>{steps.title}</Heading>
          <ol className="mt-7 grid gap-x-10 gap-y-7 sm:grid-cols-2 lg:grid-cols-3">
            {steps.items.map(({ title, text }, index) => (
              <li key={title} className="border-t border-border pt-4">
                <span
                  className="text-sm font-semibold text-primary"
                  aria-hidden
                >
                  {index + 1}
                </span>
                <h3 className="mt-1 text-lg font-semibold tracking-tight">
                  {title}
                </h3>
                <p className="mt-1 leading-relaxed text-muted-foreground">
                  {text}
                </p>
              </li>
            ))}
          </ol>
        </section>

        <section>
          <Heading>{same.title}</Heading>
          <Text>{same.text}</Text>
          <p className="mt-4">
            <Link
              href={`${getLocalizedHref("about", locale)}#ai`}
              className="font-medium text-primary underline underline-offset-4"
            >
              {same.link}
            </Link>
          </p>
          <p className="mt-7 text-sm text-muted-foreground">
            {tailoring.limit}
          </p>
        </section>
      </div>
      <StartHint locale={locale} />
    </>
  );
}
