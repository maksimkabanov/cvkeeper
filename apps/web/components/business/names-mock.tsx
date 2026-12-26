import { ArrowDown, ArrowRight } from "lucide-react";
import type { resources } from "../../lib/i18n";

type Texts = (typeof resources)["en"]["business"]["names"];

function Sheet({
  title,
  who,
  role,
  client,
  hidden,
}: {
  title: string;
  who: string;
  role: string;
  client: string;
  hidden?: boolean;
}) {
  const changed = hidden
    ? "rounded-sm bg-marker box-decoration-clone px-1.5 text-pine"
    : undefined;
  return (
    <div className="min-w-0 flex-1">
      <p className="mb-2 text-sm font-medium text-muted-foreground">{title}</p>
      <div className="rounded-xl bg-white p-5 shadow-sheet">
        <div className="flex items-center gap-3">
          <span
            className={
              hidden
                ? "size-10 shrink-0 rounded-lg bg-pine"
                : "size-10 shrink-0 rounded-full bg-primary/25"
            }
            aria-hidden
          />
          <div>
            <p className="font-semibold">
              <span className={changed}>{who}</span>
            </p>
            <p className="text-sm text-muted-foreground">{role}</p>
          </div>
        </div>
        <p className="mt-5 text-sm font-semibold">
          <span className={changed}>{client}</span>
        </p>
        <div className="mt-3 space-y-2" aria-hidden>
          {["w-full", "w-11/12", "w-3/4"].map((width) => (
            <div key={width} className={`h-1.5 rounded bg-border ${width}`} />
          ))}
        </div>
      </div>
    </div>
  );
}

/** The same resume inside a company and as its client gets it. */
export function NamesMock({ texts }: { texts: Texts }) {
  return (
    <div className="flex flex-col items-center gap-4 rounded-3xl bg-mist p-5 *:w-full sm:flex-row sm:p-8 sm:*:w-auto">
      <Sheet
        title={texts.inside}
        who={texts.person}
        role={texts.role}
        client={texts.client}
      />
      <span
        className="grid shrink-0 place-items-center text-primary"
        aria-hidden
      >
        <ArrowDown className="size-6 sm:hidden" />
        <ArrowRight className="hidden size-6 sm:block" />
      </span>
      <Sheet
        title={texts.outside}
        who="DEV-14"
        role={texts.role}
        client={texts.clientHidden}
        hidden
      />
    </div>
  );
}
