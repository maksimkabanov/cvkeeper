import { Plus } from "lucide-react";

/** Questions that open in place; `<details>`, so it works without scripts and search engines see the answers. */
export function FaqList({
  items,
}: {
  items: { question: string; answer: string }[];
}) {
  return (
    <div className="divide-y divide-border border-y border-border">
      {items.map(({ question, answer }) => (
        <details key={question} className="group">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-6 rounded-md py-5 text-lg font-medium outline-none hover:text-primary focus-visible:ring-3 focus-visible:ring-ring/50">
            {question}
            <Plus
              className="size-5 shrink-0 text-muted-foreground transition-transform group-open:rotate-45"
              aria-hidden
            />
          </summary>
          <p className="max-w-2xl pb-6 leading-relaxed text-muted-foreground">
            {answer}
          </p>
        </details>
      ))}
    </div>
  );
}
