import Image from "next/image";
import { Check, FileText } from "lucide-react";
import { type Locale } from "@repo/i18n";
import { resources } from "../../lib/i18n";
import { TEMPLATE_IDS, templateShot } from "../../lib/template-shots";

/** Small pictures of the steps, in their order. */
function Field({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-1 truncate rounded-lg border border-border bg-white px-3 py-2 text-sm">
        {value}
      </p>
    </div>
  );
}

export function Steps({ locale }: { locale: Locale }) {
  const { steps } = resources[locale].home;
  const { mock } = steps;

  const pictures = [
    <div key="profile" className="w-full max-w-64 space-y-3">
      <Field label={mock.position} value={mock.positionValue} />
      <Field label={mock.company} value="Northwind Analytics" />
      <Field label={mock.period} value={mock.periodValue} />
    </div>,
    <div key="template" className="flex w-full max-w-72 gap-3">
      {TEMPLATE_IDS.map((template, index) => (
        <div key={template} className="relative flex-1">
          <Image
            src={templateShot(locale, template, "teal")}
            alt=""
            unoptimized
            className={
              index === 0
                ? "rounded-[3px] outline-2 outline-offset-4 outline-primary"
                : "rounded-[3px] shadow-sm"
            }
          />
          {index === 0 && (
            <span className="absolute -right-3 -bottom-3 flex size-6 items-center justify-center rounded-full bg-primary text-white">
              <Check className="size-3.5" strokeWidth={3} aria-hidden />
            </span>
          )}
        </div>
      ))}
    </div>,
    <div
      key="pdf"
      className="flex w-full max-w-64 items-center gap-4 rounded-xl border border-border bg-white p-4 shadow-sm"
    >
      <span className="flex size-12 shrink-0 items-center justify-center rounded-lg bg-primary text-white">
        <FileText className="size-6" aria-hidden />
      </span>
      <div className="min-w-0">
        <p className="truncate font-medium">{mock.file}</p>
        <p className="text-sm text-muted-foreground">{mock.pages}</p>
      </div>
    </div>,
  ];

  return (
    <section className="border-y border-border">
      <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-28">
        <h2 className="max-w-2xl text-3xl font-semibold tracking-[-0.03em] sm:text-5xl">
          {steps.title}
        </h2>
        <ol className="mt-14 grid gap-12 md:grid-cols-3 md:gap-8">
          {steps.items.map(({ title, text }, index) => (
            <li key={title} className="reveal">
              <div
                aria-hidden
                className="flex h-64 items-center justify-center rounded-2xl bg-mist p-6"
              >
                {pictures[index]}
              </div>
              <h3 className="mt-6 text-xl font-semibold tracking-tight">
                {index + 1}. {title}
              </h3>
              <p className="mt-2 leading-relaxed text-muted-foreground">
                {text}
              </p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
