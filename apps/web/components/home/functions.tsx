import { type Locale } from "@repo/i18n";
import { homeFunctions } from "../../lib/functions";
import { resources } from "../../lib/i18n";
import { ReplaceMock } from "../business/replace-mock";
import { Drawing, FunctionSections } from "../function-sections";
import { SuggestedEdit } from "../suggested-edit";
import { LiveExample } from "./live-example";
import { PdfImport } from "./pdf-import";
import { ShareMock } from "./share-mock";
import { TemplateExamples } from "./template-examples";

/** The sections the list of the first screen leads to. */
export function Functions({ locale }: { locale: Locale }) {
  const { home } = resources[locale];

  return (
    <FunctionSections
      functions={homeFunctions(locale)}
      moreLabel={home.more}
      pictures={{
        tailor: (
          <Drawing>
            <SuggestedEdit texts={home.tailoring.mock} />
          </Drawing>
        ),
        "pdf-import": <PdfImport locale={locale} />,
        versions: (
          <div className="rounded-3xl bg-pine p-5 text-white sm:p-8">
            <LiveExample texts={home.hero.example} />
          </div>
        ),
        share: (
          <Drawing>
            <ShareMock texts={home.share} />
          </Drawing>
        ),
        "find-and-replace": (
          <Drawing>
            <ReplaceMock texts={home.replace} />
          </Drawing>
        ),
        templates: <TemplateExamples locale={locale} />,
      }}
    />
  );
}
