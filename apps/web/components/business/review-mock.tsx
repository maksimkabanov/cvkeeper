import { Check } from "lucide-react";
import type { resources } from "../../lib/i18n";

type Texts = (typeof resources)["en"]["business"]["features"]["review"];

/** What an employee proposes, as a manager sees it. */
export function ReviewMock({ texts }: { texts: Texts }) {
  return (
    <div className="rounded-2xl border border-border bg-white p-4 text-base text-foreground shadow-sm sm:p-6">
      <p className="font-semibold">{texts.title}</p>
      <ul className="mt-3 divide-y divide-border border-y border-border">
        {texts.items.map(({ kind, text }) => (
          <li
            key={kind}
            className="grid gap-x-4 py-2.5 sm:grid-cols-[6rem_1fr]"
          >
            <span className="text-sm leading-6 font-medium text-primary">
              {kind}
            </span>
            {text}
          </li>
        ))}
      </ul>
      <p aria-hidden className="mt-4 flex flex-wrap gap-2 text-sm font-medium">
        <span className="flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-white">
          <Check className="size-4" />
          {texts.accept}
        </span>
        <span className="rounded-lg border border-border px-3 py-1.5">
          {texts.keep}
        </span>
      </p>
    </div>
  );
}
