import Image from "next/image";
import { ArrowRight, FileText, FileUp } from "lucide-react";
import { type Locale } from "@repo/i18n";
import { resources } from "../../lib/i18n";
import { pdfImportPath } from "../../lib/site";
import { templateShot } from "../../lib/template-shots";
import { buttonClass } from "../button-link";
import { Points } from "./points";

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-1 rounded-lg border border-border bg-white px-2.5 py-1.5 text-xs sm:text-sm">
        {value}
      </p>
    </div>
  );
}

/** An old PDF on the left, the fields filled in from it on the right. */
export function PdfImport({ locale }: { locale: Locale }) {
  const { pdf } = resources[locale].home;
  const { mock } = pdf;

  return (
    <section
      id="pdf"
      className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-8 px-4 py-10 sm:px-6 sm:py-14 lg:grid-cols-2 lg:gap-16"
    >
      <Points title={pdf.title} text={pdf.text} points={pdf.points}>
        <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3">
          <a href={pdfImportPath(locale)} className={buttonClass("primary")}>
            <FileUp className="size-4" aria-hidden />
            {resources[locale].home.hero.secondary}
          </a>
          <p className="text-sm text-muted-foreground">{pdf.limit}</p>
        </div>
      </Points>

      <div
        aria-hidden
        className="flex items-center justify-center gap-3 rounded-3xl bg-mist p-5 sm:gap-5 sm:p-7"
      >
        <div className="w-1/3 max-w-40 shrink-0">
          <Image
            src={templateShot(locale, "simple", "slate")}
            alt=""
            unoptimized
            className="-rotate-3 rounded-[3px] shadow-sheet"
          />
          <p className="mt-4 flex items-center justify-center gap-1.5 text-xs font-medium">
            <FileText className="size-3.5 shrink-0 text-primary" />
            <span className="truncate">{pdf.file}</span>
          </p>
        </div>
        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary text-white">
          <ArrowRight className="size-4" />
        </span>
        <div className="min-w-0 flex-1 space-y-3 rounded-2xl border border-border bg-white p-4 shadow-sm">
          <Field label={mock.position} value={mock.positionValue} />
          <Field label={mock.company} value="Northwind Analytics" />
          <Field label={mock.period} value={mock.periodValue} />
        </div>
      </div>
    </section>
  );
}
