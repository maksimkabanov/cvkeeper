import Link from "next/link";
import { type Locale } from "@repo/i18n";
import { getLocalizedHref } from "@repo/ui/lib/utils";
import { Minus } from "lucide-react";
import { COMPANY_PLANS } from "../../lib/company-plans";
import { eurosOf } from "../../lib/euros";
import { resources } from "../../lib/i18n";
import { CONTACT_EMAIL } from "../../lib/legal";
import { breadcrumbJsonLd } from "../../lib/structured-data";
import { ComparisonMock } from "../business/comparison-mock";
import { NamesMock } from "../business/names-mock";
import { PdfsMock } from "../business/pdfs-mock";
import { Prices } from "../business/prices";
import { RequestForm } from "../business/request-form";
import { StyleMock } from "../business/style-mock";
import { TenderMock } from "../business/tender-mock";
import { UploadMock } from "../business/upload-mock";
import { Drawing } from "../drawing";
import { FaqList } from "../faq-list";
import { JsonLd } from "../json-ld";
import { PointList } from "../point-list";
import { SuggestedEdit } from "../suggested-edit";
import { Timeline } from "../timeline";

function Heading({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="text-3xl font-semibold tracking-[-0.03em] sm:text-4xl">
      {children}
    </h2>
  );
}

function Text({ children }: { children: React.ReactNode }) {
  return (
    <p className="mt-4 max-w-2xl text-lg leading-relaxed text-muted-foreground">
      {children}
    </p>
  );
}

/** What cvkeeper does for an outsourcing company that bids for a contract, and the request for a plan. */
export function BusinessPage({ locale }: { locale: Locale }) {
  const { business } = resources[locale];
  const { notYet, form, faq } = business;
  const featuresHref = getLocalizedHref("business/features", locale);

  return (
    <>
      <JsonLd data={breadcrumbJsonLd(locale, "business")} />
      <section className="bg-pine text-white">
        <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-x-14 gap-y-8 px-4 py-7 sm:px-6 sm:py-9 lg:grid-cols-[1.2fr_1fr]">
          <div>
            <h1 className="text-[2.1rem] leading-[1.06] font-semibold tracking-[-0.035em] sm:text-5xl">
              {business.title}{" "}
              <span className="block text-marker">{business.titleAccent}</span>
            </h1>
            <p className="mt-4 max-w-xl text-lg leading-snug text-white/80 sm:leading-relaxed">
              {business.intro}
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
              <a
                href="#request"
                className="inline-flex h-12 items-center rounded-xl bg-white px-6 font-medium text-pine transition-colors outline-none hover:bg-mist focus-visible:ring-3 focus-visible:ring-white/60 focus-visible:ring-offset-2 focus-visible:ring-offset-pine"
              >
                {business.cta}
              </a>
              <Link
                href={featuresHref}
                className="font-medium underline underline-offset-4"
              >
                {business.more}
              </Link>
            </div>
            <p className="mt-5 max-w-xl text-white/75">
              {business.priceLine.replace(
                "{price}",
                eurosOf(locale, COMPANY_PLANS[0].price),
              )}
            </p>
          </div>
          <div aria-hidden>
            <TenderMock texts={business} />
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
        <Heading>{business.story.title}</Heading>
        <Timeline
          steps={business.story.steps}
          pictures={[
            <Drawing key="choose">
              <ComparisonMock texts={business.features.comparison} />
            </Drawing>,
            <Drawing key="tailor">
              <SuggestedEdit texts={business.versions.ai.mock} />
            </Drawing>,
            <div key="names" aria-hidden>
              <NamesMock texts={business.names} />
            </div>,
            <Drawing key="pdfs">
              <PdfsMock texts={business} />
            </Drawing>,
          ]}
        />
      </section>

      <section className="bg-pine text-white">
        <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-x-14 gap-y-8 px-4 py-10 sm:px-6 sm:py-14 lg:grid-cols-2">
          <div>
            <Heading>{business.ready.title}</Heading>
            <p className="mt-4 text-lg leading-relaxed text-white/80">
              {business.ready.text}
            </p>
            <PointList items={business.ready.items} dark className="mt-7" />
          </div>
          <div aria-hidden>
            <StyleMock texts={business.style} />
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-x-14 gap-y-8 px-4 py-10 sm:px-6 sm:py-14 lg:grid-cols-2">
        <div>
          <Heading>{business.start.title}</Heading>
          <Text>{business.start.text}</Text>
          <PointList items={business.start.items} className="mt-6" />
        </div>
        <Drawing>
          <UploadMock texts={business.upload} />
        </Drawing>
      </section>

      <Prices locale={locale} />

      <section id="request" className="bg-mist">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 sm:py-20 lg:grid-cols-[1fr_1.6fr] lg:gap-14">
          <div>
            <Heading>{form.title}</Heading>
            <Text>{form.text}</Text>
            <Text>{business.status}</Text>
            <h3 className="mt-10 text-lg font-semibold">{notYet.title}</h3>
            <p className="mt-1.5 leading-relaxed text-muted-foreground">
              {notYet.text}
            </p>
            <a
              href={`mailto:${CONTACT_EMAIL}`}
              className="mt-1.5 inline-block font-medium text-primary underline underline-offset-4"
            >
              {CONTACT_EMAIL}
            </a>
            <p className="mt-5 text-muted-foreground">{notYet.list}</p>
            <ul className="mt-3 space-y-2.5 text-muted-foreground">
              {notYet.items.map((item) => (
                <li key={item} className="flex gap-2.5 leading-relaxed">
                  <Minus className="mt-1 size-4 shrink-0" aria-hidden />
                  {item}
                </li>
              ))}
            </ul>
          </div>
          <RequestForm
            locale={locale}
            texts={form}
            privacyHref={getLocalizedHref("privacy", locale)}
          />
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl gap-6 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-[1fr_2fr] lg:gap-10">
        <Heading>{faq.title}</Heading>
        <FaqList items={faq.items} />
      </section>
    </>
  );
}
