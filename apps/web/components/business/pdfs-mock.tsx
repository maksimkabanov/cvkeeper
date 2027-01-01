import { Download, FileText } from "lucide-react";
import type { resources } from "../../lib/i18n";

type Texts = (typeof resources)["en"]["business"];

/** The finished resumes as files, named as the product names them. */
export function PdfsMock({
  texts: { tender, style },
}: {
  texts: Pick<Texts, "tender" | "style">;
}) {
  return (
    <div className="rounded-2xl bg-white p-5 shadow-sheet sm:p-6">
      <ul className="divide-y divide-border">
        {style.names.map((name, index) => (
          <li key={name} className="flex items-center gap-3 py-3 first:pt-0">
            <FileText className="size-5 shrink-0 text-primary" />
            <span className="min-w-0 wrap-anywhere">
              {name} - {style.roles[index]}.pdf
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-2 inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 font-medium text-white">
        <Download className="size-4" />
        {tender.download}
      </p>
    </div>
  );
}
