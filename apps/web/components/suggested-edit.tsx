import { Check } from "lucide-react";

export type SuggestedEditTexts = {
  asksFor: string;
  before: string;
  after: string;
  evidence: string;
  accept: string;
  edit: string;
  reject: string;
};

/**
 * An edit AI suggests for a vacancy, as the app shows it. Its buttons are a drawing and do nothing, so a screen reader
 * does not hear of them. `labels` tell it which text is the old one, where the whole edit is not decoration.
 */
export function SuggestedEdit({
  texts,
  labels,
}: {
  texts: SuggestedEditTexts;
  labels?: { before: string; after: string };
}) {
  const { asksFor, before, after, evidence, accept, edit, reject } = texts;

  return (
    <div className="rounded-2xl border border-border bg-white p-4 shadow-sm sm:p-6">
      <p className="text-sm font-medium text-primary">{asksFor}</p>
      <p className="mt-4 text-muted-foreground line-through decoration-muted-foreground/40">
        {labels && <span className="sr-only">{labels.before}: </span>}
        {before}
      </p>
      <p className="mt-2 rounded-lg bg-primary/10 px-3 py-2 leading-relaxed font-medium">
        {labels && <span className="sr-only">{labels.after}: </span>}
        {after}
      </p>
      <p className="mt-3 text-sm text-muted-foreground">{evidence}</p>
      <p aria-hidden className="mt-5 flex flex-wrap gap-2 text-sm font-medium">
        <span className="flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-white">
          <Check className="size-4" />
          {accept}
        </span>
        <span className="rounded-lg border border-border px-3 py-1.5">
          {edit}
        </span>
        <span className="rounded-lg border border-border px-3 py-1.5">
          {reject}
        </span>
      </p>
    </div>
  );
}
