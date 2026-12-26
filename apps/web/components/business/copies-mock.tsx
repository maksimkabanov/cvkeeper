import { Copy, FileText } from "lucide-react";
import type { resources } from "../../lib/i18n";

type Texts = (typeof resources)["en"]["business"]["versions"]["copies"];

/** The list of profiles: the copies for a request in a group of their own, the originals under them. */
export function CopiesMock({ texts }: { texts: Texts }) {
  const groups = [
    { title: texts.project, copies: true },
    { title: texts.original, copies: false },
  ];

  return (
    <div className="space-y-5 rounded-2xl border border-border bg-white p-4 shadow-sm sm:p-6">
      {groups.map(({ title, copies }) => (
        <div key={title}>
          <p className="text-sm font-semibold">{title}</p>
          <ul className="mt-2 space-y-2 text-sm">
            {texts.items.map((item) => (
              <li
                key={item}
                className="flex items-center gap-2.5 rounded-lg border border-border px-3 py-2.5"
              >
                {copies ? (
                  <Copy className="size-4 shrink-0 text-primary" aria-hidden />
                ) : (
                  <FileText
                    className="size-4 shrink-0 text-muted-foreground"
                    aria-hidden
                  />
                )}
                <span className="min-w-0 flex-1">{item}</span>
                {copies && (
                  <span className="text-xs text-muted-foreground">
                    {texts.mark}
                  </span>
                )}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
