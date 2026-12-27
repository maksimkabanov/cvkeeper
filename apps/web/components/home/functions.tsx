import { type Locale } from "@repo/i18n";
import { homeFunctions, type HomeFunctionId } from "../../lib/home-functions";
import { resources } from "../../lib/i18n";
import { ReplaceMock } from "../business/replace-mock";
import { SuggestedEdit } from "../suggested-edit";
import { FunctionSection } from "./function-section";
import { LiveExample } from "./live-example";
import { PdfImport } from "./pdf-import";
import { ShareMock } from "./share-mock";
import { TemplateExamples } from "./template-examples";

/** A drawing of what the text beside it says; decoration for a screen reader. */
function Drawing({ children }: { children: React.ReactNode }) {
  return (
    <div aria-hidden className="rounded-3xl bg-mist p-5 sm:p-8">
      {children}
    </div>
  );
}

/** The sections the list of the first screen leads to. */
export function Functions({ locale }: { locale: Locale }) {
  const { home } = resources[locale];

  const pictures: Record<HomeFunctionId, React.ReactNode> = {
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
  };

  return (
    <div>
      {homeFunctions(locale).map((texts, index) => (
        <FunctionSection
          key={texts.id}
          texts={texts}
          moreLabel={home.more}
          pictureFirst={index % 2 === 1}
        >
          {pictures[texts.id]}
        </FunctionSection>
      ))}
    </div>
  );
}
