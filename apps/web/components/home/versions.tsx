import { ArrowRight, FileUser } from "lucide-react";
import { type Locale } from "@repo/i18n";
import { cn } from "@repo/ui/lib/utils";
import { resources } from "../../lib/i18n";

function Card({
  title,
  text,
  children,
}: {
  title: string;
  text: string;
  /** A small drawing of the feature; decoration for a screen reader. */
  children: React.ReactNode;
}) {
  return (
    <article className="reveal flex flex-col rounded-3xl border border-border bg-white p-6">
      <div
        aria-hidden
        className="mb-5 flex flex-1 items-center justify-center md:min-h-48"
      >
        {children}
      </div>
      <h3 className="text-xl font-semibold tracking-tight">{title}</h3>
      <p className="mt-1.5 leading-relaxed text-muted-foreground">{text}</p>
    </article>
  );
}

function Profile({ name, main }: { name: string; main?: boolean }) {
  return (
    <div
      className={cn(
        "flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium",
        main
          ? "border-primary bg-primary text-white"
          : "border-border bg-white",
      )}
    >
      <FileUser className={cn("size-4 shrink-0", !main && "text-primary")} />
      {name}
    </div>
  );
}

/** Copies of a profile for different jobs, and what keeps many of them in order. */
export function Versions({ locale }: { locale: Locale }) {
  const { title, text, copies, groups, replace } =
    resources[locale].home.versions;

  return (
    <section className="bg-mist">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
        <h2 className="text-3xl font-semibold tracking-[-0.03em] sm:text-4xl">
          {title}
        </h2>
        <p className="mt-4 max-w-2xl text-lg leading-relaxed text-muted-foreground">
          {text}
        </p>
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          <Card title={copies.title} text={copies.text}>
            <div className="w-full max-w-64">
              <Profile name={copies.base} main />
              <div className="ml-4 space-y-2 border-l-2 border-primary/30 pt-2 pl-4">
                {copies.variants.map((variant) => (
                  <Profile key={variant} name={variant} />
                ))}
              </div>
            </div>
          </Card>

          <Card title={groups.title} text={groups.text}>
            <div className="w-full max-w-64 space-y-3">
              {groups.items.map(({ name, profiles }) => (
                <div key={name} className="space-y-2">
                  <p className="text-xs font-medium text-muted-foreground">
                    {name}
                  </p>
                  {profiles.map((profile) => (
                    <Profile key={profile} name={profile} />
                  ))}
                </div>
              ))}
            </div>
          </Card>

          <Card title={replace.title} text={replace.text}>
            <div className="text-center">
              <div className="flex items-center justify-center gap-3 text-lg font-medium">
                <span className="rounded-lg bg-red-50 px-3 py-1.5 text-red-800 line-through decoration-red-800/50">
                  {replace.before}
                </span>
                <ArrowRight className="size-4 text-muted-foreground" />
                <span className="rounded-lg bg-primary/10 px-3 py-1.5 text-primary">
                  {replace.after}
                </span>
              </div>
              <p className="mt-3 text-sm text-muted-foreground">
                {replace.found}
              </p>
            </div>
          </Card>
        </div>
      </div>
    </section>
  );
}
