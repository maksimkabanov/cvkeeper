import { ArrowDown, type LucideIcon } from "lucide-react";
import type { ShownFunction } from "../lib/functions";

/**
 * What the product does, line by line, on a dark first screen. Each line leads down to its section, and the arrows say that
 * there is more below.
 */
export function FunctionList<Id extends string>({
  label,
  functions,
  icons,
}: {
  label: string;
  functions: ShownFunction<Id>[];
  icons: Record<Id, LucideIcon>;
}) {
  return (
    <nav aria-label={label}>
      <p aria-hidden className="text-sm font-medium text-white/75">
        {label}
      </p>
      <ul className="mt-2 divide-y divide-white/15 border-y border-white/15">
        {functions.map(({ id, title, note }) => {
          const Icon: LucideIcon = icons[id];
          return (
            <li key={id}>
              <a
                href={`#${id}`}
                className="group flex items-center gap-4 rounded-md py-2.5 outline-none focus-visible:ring-3 focus-visible:ring-marker"
              >
                <Icon className="size-6 shrink-0 text-marker" aria-hidden />
                <span className="min-w-0 flex-1 leading-snug">
                  <span className="block font-semibold group-hover:text-marker sm:text-lg sm:leading-snug">
                    {title}
                  </span>
                  <span className="block text-sm text-white/75">{note}</span>
                </span>
                <ArrowDown
                  className="size-5 shrink-0 text-white/60 transition-transform group-hover:translate-y-0.5 group-hover:text-marker"
                  aria-hidden
                />
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
