import { Plus } from "lucide-react";

/** A line that opens in place; `<details>`, so it works without scripts and search engines see what is inside. */
export function Disclosure({
  id,
  title,
  note,
  children,
}: {
  id?: string;
  title: string;
  /** Smaller, under the title. */
  note?: string;
  children: React.ReactNode;
}) {
  return (
    <details id={id} className="group">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-6 rounded-md py-4 text-lg font-medium outline-none hover:text-primary focus-visible:ring-3 focus-visible:ring-ring/50">
        <span>
          {title}
          {note && (
            <span className="mt-0.5 block text-base font-normal text-muted-foreground">
              {note}
            </span>
          )}
        </span>
        <Plus
          className="size-5 shrink-0 text-muted-foreground transition-transform group-open:rotate-45"
          aria-hidden
        />
      </summary>
      <p className="max-w-2xl pb-5 leading-relaxed text-muted-foreground">
        {children}
      </p>
    </details>
  );
}
