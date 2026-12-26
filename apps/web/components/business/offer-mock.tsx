import { CalendarDays, Download } from "lucide-react";
import type { resources } from "../../lib/i18n";

type Texts = (typeof resources)["en"]["business"]["offer"];

/** What a client sees at the link of a company: people with codes instead of names. */
export function OfferMock({ texts }: { texts: Texts }) {
  return (
    <figure>
      <figcaption className="mb-3 text-sm font-medium text-white/70">
        {texts.label}
      </figcaption>
      <div className="rounded-2xl bg-white p-5 text-foreground shadow-sheet sm:p-7">
        <div className="flex items-center gap-2.5">
          <span
            className="grid size-8 place-items-center rounded-lg bg-pine text-sm font-semibold text-white"
            aria-hidden
          >
            {texts.company.charAt(0)}
          </span>
          <span className="font-semibold">{texts.company}</span>
        </div>
        <p className="mt-5 text-xl leading-snug font-semibold tracking-tight sm:text-2xl">
          {texts.title}
        </p>
        <p className="mt-2 flex items-center gap-2 text-sm text-muted-foreground">
          <CalendarDays className="size-4 shrink-0" aria-hidden />
          {texts.from}
        </p>
        <ul className="mt-5 divide-y divide-border border-y border-border">
          {texts.people.map(({ code, role, fit }) => (
            <li
              key={code}
              className="grid grid-cols-[4.5rem_1fr] items-baseline gap-x-3 py-3"
            >
              <span className="font-mono text-sm">
                <mark className="rounded-sm bg-marker px-1.5 py-0.5 text-pine">
                  {code}
                </mark>
              </span>
              <span>
                <span className="block font-semibold">{role}</span>
                <span className="block text-sm text-muted-foreground">
                  {fit}
                </span>
              </span>
            </li>
          ))}
        </ul>
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 text-sm">
          <span className="inline-flex items-center gap-2 font-medium text-primary">
            <Download className="size-4" aria-hidden />
            {texts.download}
          </span>
          <span className="text-muted-foreground">{texts.until}</span>
        </div>
      </div>
    </figure>
  );
}
