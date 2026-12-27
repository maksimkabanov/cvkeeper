import { Check, FileText } from "lucide-react";
import type { resources } from "../../lib/i18n";

type Texts = (typeof resources)["en"]["business"]["upload"];

/** Files as people name them, and whose resume AI found in each. */
export function UploadMock({ texts }: { texts: Texts }) {
  return (
    <div className="rounded-2xl border border-border bg-white p-4 shadow-sm sm:p-6">
      <p className="font-semibold">{texts.title}</p>
      <ul className="mt-3 divide-y divide-border border-y border-border">
        {texts.files.map(({ file, who }) => (
          <li key={file} className="flex items-center gap-3 py-3">
            <FileText className="size-5 shrink-0 text-muted-foreground" />
            <span className="min-w-0 flex-1 leading-snug">
              <span className="block truncate text-sm text-muted-foreground">
                {file}
              </span>
              <span className="block font-medium">{who}</span>
            </span>
            <Check className="size-5 shrink-0 text-primary" />
          </li>
        ))}
      </ul>
      <p className="mt-4 inline-block rounded-lg bg-primary px-3 py-1.5 text-sm font-medium text-white">
        {texts.button}
      </p>
    </div>
  );
}
