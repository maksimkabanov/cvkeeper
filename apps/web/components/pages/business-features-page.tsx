import Link from "next/link";
import { type Locale } from "@repo/i18n";
import { getLocalizedHref } from "@repo/ui/lib/utils";
import { resources } from "../../lib/i18n";
import { breadcrumbJsonLd } from "../../lib/structured-data";
import { Article, type ArticleSection } from "../article";
import { ComparisonMock } from "../business/comparison-mock";
import { CopiesMock } from "../business/copies-mock";
import { NamesMock } from "../business/names-mock";
import { OfferMock } from "../business/offer-mock";
import { ReplaceMock } from "../business/replace-mock";
import { ReviewMock } from "../business/review-mock";
import { JsonLd } from "../json-ld";
import { PageIntro } from "../page-intro";
import { SuggestedEdit } from "../suggested-edit";

function Points({ items }: { items: string[] }) {
  return (
    <ul className="mt-4 list-disc space-y-1.5 pl-5 marker:text-primary">
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  );
}

/** Everything a company can do, one section for each feature, and what is still missing. */
export function BusinessFeaturesPage({ locale }: { locale: Locale }) {
  const { business } = resources[locale];
  const { features, names, versions, offer, notYet } = business;

  /** Pictures of the sections, by their ids. */
  const pictures: Record<string, React.ReactNode> = {
    "without-names": <NamesMock texts={names} />,
    copies: <CopiesMock texts={versions.copies} />,
    ai: <SuggestedEdit texts={versions.ai.mock} />,
    "find-and-replace": <ReplaceMock texts={versions.replace} />,
    comparison: <ComparisonMock texts={features.comparison} />,
    offers: (
      <div className="rounded-3xl bg-pine p-5 sm:p-8">
        <OfferMock texts={offer} />
      </div>
    ),
    approvals: <ReviewMock texts={features.review} />,
  };

  const sections: ArticleSection[] = [
    ...features.sections.map(({ id, title, text, points }) => ({
      id,
      title,
      content: (
        <>
          {text.map((paragraph) => (
            <p key={paragraph} className="mt-4">
              {paragraph}
            </p>
          ))}
          <Points items={points} />
          {pictures[id] && (
            <div className="mt-7 max-w-2xl text-base text-foreground">
              {pictures[id]}
            </div>
          )}
        </>
      ),
    })),
    {
      id: "not-yet",
      title: features.notYet,
      content: (
        <>
          <Points items={notYet.items} />
          <p className="mt-4">
            {notYet.title} {notYet.text}
          </p>
        </>
      ),
    },
  ];

  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd(locale, "business", {
          name: features.nav,
          path: "features",
        })}
      />
      <PageIntro title={features.title}>{features.intro}</PageIntro>
      <Article contents={features.contents} sections={sections} />
      <p className="mx-auto max-w-6xl px-4 pb-12 text-muted-foreground sm:px-6 sm:pb-16">
        {business.status}{" "}
        <Link
          href={`${getLocalizedHref("business", locale)}#request`}
          className="font-medium text-primary underline underline-offset-4"
        >
          {business.cta}
        </Link>
      </p>
    </>
  );
}
