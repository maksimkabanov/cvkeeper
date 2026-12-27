import { Check, Link2 } from "lucide-react";
import type { resources } from "../../lib/i18n";

type Texts = (typeof resources)["en"]["home"]["share"];

/** A link that was sent, and a correction made after that. */
export function ShareMock({ texts }: { texts: Texts }) {
  const { name, sent, before, after, saved } = texts;

  return (
    <div className="rounded-2xl border border-border bg-white p-4 shadow-sm sm:p-6">
      <p className="flex items-center gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-primary/10 text-primary">
          <Link2 className="size-5" />
        </span>
        <span className="leading-snug">
          <span className="block font-medium">{name}</span>
          <span className="block text-sm text-muted-foreground">{sent}</span>
        </span>
      </p>
      <p className="mt-5 text-muted-foreground line-through decoration-muted-foreground/40">
        {before}
      </p>
      <p className="mt-1.5">
        <span className="marker mx-0 font-medium">{after}</span>
      </p>
      <p className="mt-5 flex items-center gap-2 text-sm font-medium text-primary">
        <Check className="size-4 shrink-0" />
        {saved}
      </p>
    </div>
  );
}
