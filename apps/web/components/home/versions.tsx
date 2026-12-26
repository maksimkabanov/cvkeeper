import { ArrowRight, FileUser } from "lucide-react";
import { type Locale } from "@repo/i18n";
import { cn } from "@repo/ui/lib/utils";
import { resources } from "../../lib/i18n";

type Resume = { name: string; position: string; skills: string[] };

/** Lines of the drawn resume by their lengths, and which of them each copy brings to the top. */
const LINES = ["w-11/12", "w-3/4", "w-full", "w-2/3", "w-5/6"];
const FIRST_LINES = [
  [2, 3],
  [1, 4],
];

/** The top of a resume in short. What a version changed against `base` is marked. */
function ResumeCard({
  resume,
  base,
  first = [],
}: {
  resume: Resume;
  base?: Resume;
  first?: number[];
}) {
  const { name, position, skills } = resume;
  const lines = [
    ...first,
    ...LINES.keys().filter((line) => !first.includes(line)),
  ];

  return (
    <div
      className={cn("rounded-md bg-white p-5 shadow-sheet", !base && "sm:p-6")}
    >
      <p className="flex items-center gap-2 text-sm text-muted-foreground">
        <FileUser className="size-4 shrink-0 text-primary" />
        {name}
      </p>
      <p className="mt-2 text-lg font-semibold tracking-tight">
        <span className={cn(base && "marker")}>{position}</span>
      </p>
      <p className="mt-2 flex flex-wrap gap-x-3 gap-y-1.5 text-sm">
        {skills.map((skill, index) => (
          <span
            key={skill}
            className={cn(
              base && skill !== base.skills[index] && "marker mx-0",
            )}
          >
            {skill}
          </span>
        ))}
      </p>
      <div className="mt-4 space-y-2.5">
        {lines.map((line) => (
          <div
            key={line}
            className={cn(
              "h-2 rounded-xs",
              LINES[line],
              first.includes(line) ? "bg-marker" : "bg-border",
            )}
          />
        ))}
      </div>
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
        className="mt-8 grid items-center gap-5 rounded-3xl bg-mist p-5 sm:p-8 lg:grid-cols-[1fr_auto_1fr_1fr] lg:gap-7"
      >
        <ResumeCard resume={base} />
        <ArrowRight className="mx-auto size-6 rotate-90 text-primary lg:rotate-0" />
        {copies.map((copy, index) => (
          <ResumeCard
            key={copy.name}
            resume={copy}
            base={base}
            first={FIRST_LINES[index]}
          />
        ))}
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
