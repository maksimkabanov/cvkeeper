import { FileUser } from "lucide-react";
import { type Locale } from "@repo/i18n";
import { cn } from "@repo/ui/lib/utils";
import { resources } from "../../lib/i18n";

type Resume = { name: string; position: string; skills: string[] };

/** The top of a resume in short. What a version changed against `base` is marked. */
function ResumeCard({ resume, base }: { resume: Resume; base?: Resume }) {
  const { name, position, skills } = resume;
  const mark = "bg-primary/10 text-primary";

  return (
    <div
      className={cn(
        "rounded-2xl border bg-white p-4 shadow-sm sm:p-5",
        base ? "border-border" : "border-primary",
      )}
    >
      <p className="flex items-center gap-2 text-sm text-muted-foreground">
        <FileUser className="size-4 shrink-0 text-primary" />
        {name}
      </p>
      <p className="mt-2 text-lg font-semibold tracking-tight">
        <span className={cn(base && `${mark} -mx-1 rounded px-1`)}>
          {position}
        </span>
      </p>
      <p className="mt-2 flex flex-wrap gap-1.5 text-sm">
        {skills.map((skill, index) => (
          <span
            key={skill}
            className={cn(
              "rounded-md px-2 py-0.5",
              base && skill !== base.skills[index] ? mark : "bg-mist",
            )}
          >
            {skill}
          </span>
        ))}
      </p>
    </div>
  );
}

/** The main resume and the versions made from it: the reason to keep a resume here. */
export function Versions({ locale }: { locale: Locale }) {
  const { title, text, base, copies, points, note } =
    resources[locale].home.versions;

  return (
    <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
      <h2 className="text-3xl font-semibold tracking-[-0.03em] sm:text-4xl">
        {title}
      </h2>
      <p className="mt-4 max-w-2xl text-lg leading-relaxed text-muted-foreground">
        {text}
      </p>

      {/* A drawing of what the text says; decoration for a screen reader. */}
      <div
        aria-hidden
        className="mt-8 grid items-center rounded-3xl bg-mist p-5 sm:p-8 md:grid-cols-[1fr_1.2fr]"
      >
        <ResumeCard resume={base} />
        <div className="ml-6 space-y-4 border-l-2 border-primary/30 pt-4 pl-5 md:ml-10 md:py-2 md:pl-10">
          {copies.map((copy) => (
            <ResumeCard key={copy.name} resume={copy} base={base} />
          ))}
        </div>
      </div>

      <dl className="mt-8 grid gap-6 md:grid-cols-3 md:gap-10">
        {points.map(({ title, text }) => (
          <div key={title}>
            <dt className="text-lg font-semibold tracking-tight">{title}</dt>
            <dd className="mt-1 leading-relaxed text-muted-foreground">
              {text}
            </dd>
          </div>
        ))}
      </dl>
      <p className="mt-6 text-sm text-muted-foreground">{note}</p>
    </section>
  );
}
