import { ArrowRight, FileUser } from "lucide-react";
import { type Locale } from "@repo/i18n";
import { cn } from "@repo/ui/lib/utils";
import { resources } from "../../lib/i18n";

function Feature({
  title,
  text,
  className,
  children,
}: {
  title: string;
  text: string;
  className?: string;
  /** A small drawing of the feature; decoration for a screen reader. */
  children: React.ReactNode;
}) {
  return (
    <article
      className={cn(
        "reveal flex flex-col rounded-3xl border border-border bg-white p-6 sm:p-8",
        className,
      )}
    >
      <div
        aria-hidden
        className="mb-8 flex min-h-44 flex-1 items-center justify-center"
      >
        {children}
      </div>
      <h3 className="text-xl font-semibold tracking-tight">{title}</h3>
      <p className="mt-2 leading-relaxed text-muted-foreground">{text}</p>
    </article>
  );
}

const chip =
  "flex items-center gap-2 rounded-xl border border-border bg-white px-4 py-3 text-sm font-medium shadow-sm";

/** Grey lines standing for text. */
function Lines({
  widths,
  className,
}: {
  widths: string[];
  className?: string;
}) {
  return (
    <div className={cn("space-y-1.5", className)}>
      {widths.map((width, index) => (
        <div
          key={index}
          className="h-1.5 rounded-full bg-border"
          style={{ width }}
        />
      ))}
    </div>
  );
}

export function Features({ locale }: { locale: Locale }) {
  const t = resources[locale].home.features;

  return (
    <section className="bg-mist">
      <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-28">
        <h2 className="max-w-3xl text-3xl font-semibold tracking-[-0.03em] sm:text-5xl">
          {t.title}
        </h2>
        <div className="mt-14 grid gap-5 md:grid-cols-2 lg:grid-cols-6">
          <Feature {...t.copies} className="lg:col-span-4">
            <div className="flex w-full max-w-lg flex-col items-center gap-4 sm:flex-row sm:gap-0">
              <div className={cn(chip, "border-primary bg-primary text-white")}>
                <FileUser className="size-4 shrink-0" />
                {t.copies.base}
              </div>
              <svg
                viewBox="0 0 80 160"
                className="hidden h-40 min-w-12 flex-1 text-primary/40 sm:block"
                preserveAspectRatio="none"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
              >
                <path
                  d="M0 80C45 80 35 24 80 24M0 80h80M0 80c45 0 35 56 80 56"
                  vectorEffect="non-scaling-stroke"
                />
              </svg>
              <div className="flex flex-col gap-3">
                {t.copies.variants.map((variant) => (
                  <div key={variant} className={chip}>
                    <FileUser className="size-4 shrink-0 text-primary" />
                    {variant}
                  </div>
                ))}
              </div>
            </div>
          </Feature>

          <Feature {...t.replace} className="lg:col-span-2">
            <div className="text-center">
              <div className="flex items-center justify-center gap-3 text-lg font-medium">
                <span className="rounded-lg bg-red-50 px-3 py-1.5 text-red-800 line-through decoration-red-800/50">
                  {t.replace.before}
                </span>
                <ArrowRight className="size-4 text-muted-foreground" />
                <span className="rounded-lg bg-primary/10 px-3 py-1.5 text-primary">
                  {t.replace.after}
                </span>
              </div>
              <p className="mt-4 text-sm text-muted-foreground">
                {t.replace.found}
              </p>
            </div>
          </Feature>

          <Feature {...t.projects} className="lg:col-span-2">
            <div className="w-full max-w-64">
              <p className="font-semibold">{t.projects.company}</p>
              <ul className="mt-3 space-y-2 border-l-2 border-primary pl-4">
                {t.projects.items.map((project) => (
                  <li
                    key={project}
                    className="rounded-lg bg-mist px-3 py-2 text-sm"
                  >
                    {project}
                  </li>
                ))}
              </ul>
            </div>
          </Feature>

          <Feature {...t.ats} className="lg:col-span-4">
            <div className="w-full max-w-lg rounded-xl bg-pine p-5 text-white">
              <p className="text-xs text-white/60">{t.ats.label}</p>
              <div className="mt-3 space-y-1.5 font-mono text-[0.8rem] leading-relaxed sm:text-sm">
                {t.ats.lines.map((line) => (
                  <p key={line}>{line}</p>
                ))}
              </div>
            </div>
          </Feature>

          <Feature {...t.pages} className="lg:col-span-3">
            <div className="flex items-start gap-4">
              <div className="h-44 w-32 rounded-[3px] bg-white p-3 shadow-sheet">
                <Lines widths={["60%", "100%", "90%", "95%"]} />
                <Lines
                  className="mt-4"
                  widths={["50%", "100%", "85%", "70%"]}
                />
                <div className="mt-4 h-9 rounded border border-dashed border-primary/40" />
              </div>
              <div className="h-44 w-32 rounded-[3px] bg-white p-3 shadow-sheet">
                <div className="rounded bg-primary/10 p-2">
                  <div className="h-1.5 w-1/2 rounded-full bg-primary" />
                  <Lines
                    className="mt-2 [&>div]:bg-primary/25"
                    widths={["100%", "90%", "95%", "60%"]}
                  />
                </div>
                <Lines className="mt-4" widths={["55%", "100%", "80%"]} />
              </div>
            </div>
          </Feature>

          <Feature {...t.json} className="lg:col-span-3">
            <pre className="w-full max-w-sm overflow-hidden rounded-xl bg-mist p-5 font-mono text-[0.8rem] leading-relaxed sm:text-sm">
              {`{
  `}
              <span className="text-primary">&quot;work&quot;</span>
              {`: [{
    `}
              <span className="text-primary">&quot;name&quot;</span>
              {`: "Harbor Systems",
    `}
              <span className="text-primary">&quot;startDate&quot;</span>
              {`: "2017-02"
  }]
}`}
            </pre>
          </Feature>
        </div>
      </div>
    </section>
  );
}
