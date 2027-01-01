import { cn } from "@repo/ui/lib/utils";
import type { resources } from "../../lib/i18n";

type Texts = (typeof resources)["en"]["home"]["vacancies"];

/** A small page with a name and lines; on a resume the line changed for the vacancy is highlighted. */
function Paper({ label, resume }: { label: string; resume?: boolean }) {
  return (
    <span className="w-14 sm:w-16">
      <span className="mx-auto block h-12 w-9 space-y-1 rounded-[3px] border border-border bg-white px-1.5 pt-2 shadow-sm">
        <span
          className={cn("block h-1 rounded-full bg-pine/70", resume && "w-3/5")}
        />
        <span className="block h-[3px] rounded-full bg-border" />
        <span
          className={cn(
            "block rounded-full",
            resume ? "h-1.5 bg-marker" : "h-[3px] bg-border",
          )}
        />
        <span className="block h-[3px] w-4/5 rounded-full bg-border" />
      </span>
      <span className="mt-1 block truncate text-center text-xs text-muted-foreground">
        {label}
      </span>
    </span>
  );
}

/** The vacancies of someone who looks for a job, each with the papers made for it. */
export function VacancyList({ texts }: { texts: Texts }) {
  return (
    <div className="rounded-2xl bg-white px-4 pt-4 pb-1 text-foreground shadow-sheet sm:px-6 sm:pt-5">
      <p className="font-semibold">{texts.title}</p>
      <ul className="mt-2 divide-y divide-border">
        {texts.rows.map(({ title, company, date }) => (
          <li key={company} className="flex items-center gap-3 py-2.5">
            <span className="min-w-0 flex-1 leading-snug">
              <span className="block font-medium">{title}</span>
              <span className="block text-sm text-muted-foreground">
                {company}
              </span>
              <span className="block text-sm text-muted-foreground">
                {date}
              </span>
            </span>
            <span className="flex shrink-0">
              <Paper label={texts.resume} resume />
              <Paper label={texts.letter} />
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
