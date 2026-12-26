import Link from "next/link";
import { type Locale } from "@repo/i18n";
import { getLocalizedHref } from "@repo/ui/lib/utils";
import { ArrowRight, Check, Minus } from "lucide-react";
import { resources } from "../../lib/i18n";
import { breadcrumbJsonLd } from "../../lib/structured-data";
import { CopiesMock } from "../business/copies-mock";
import { NamesMock } from "../business/names-mock";
import { OfferMock } from "../business/offer-mock";
import { ReplaceMock } from "../business/replace-mock";
import { RequestForm } from "../business/request-form";
import { StyleMock } from "../business/style-mock";
import { buttonClass } from "../button-link";
import { FaqList } from "../faq-list";
import { JsonLd } from "../json-ld";
import { SuggestedEdit } from "../suggested-edit";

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

/** One way to fit resumes to a request, with a picture of it. */
function Way({
  title,
  text,
  children,
}: {
  title: string;
  text: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-w-0 flex-col">
      <h3 className="text-xl font-semibold tracking-tight">{title}</h3>
      <p className="mt-2 mb-6 leading-relaxed text-muted-foreground">{text}</p>
      <div className="flex-1 rounded-3xl bg-mist p-4 sm:p-5">{children}</div>
    </div>
  );
}

/** What cvkeeper does for a company that offers its people to clients, and the request for a plan. */
export function BusinessPage({ locale }: { locale: Locale }) {
  const { business } = resources[locale];
  const { flow, names, versions, rest, notYet, form, faq } = business;
  const featuresHref = getLocalizedHref("business/features", locale);

  return (
    <>
      <JsonLd data={breadcrumbJsonLd(locale, "business")} />
      <section className="bg-pine text-white">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-[1.1fr_1fr] lg:gap-14">
          <div>
            <h1 className="text-4xl leading-[1.06] font-semibold tracking-[-0.04em] sm:text-5xl lg:text-[3.5rem]">
              {business.title}{" "}
              <span className="text-marker">{business.titleAccent}</span>
            </h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-white/80 sm:text-xl">
              {business.intro}
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-x-7 gap-y-4">
              <a
                href="#request"
                className={buttonClass(
                  "primary",
                  "bg-marker text-pine hover:bg-white focus-visible:ring-white/60",
                )}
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
            <p className="mt-4 text-sm text-white/70">{business.status}</p>
          </div>
          <StyleMock texts={business.style} />
        </div>
      </section>

      <div className="mx-auto max-w-6xl space-y-16 px-4 py-12 sm:space-y-24 sm:px-6 sm:py-20">
        <section>
          <Heading>{flow.title}</Heading>
          <Text>{flow.text}</Text>
          <ol className="mt-9 grid gap-x-8 gap-y-8 md:grid-cols-3">
            {flow.steps.map(({ title, text }, index) => (
              <li key={title} className="border-t-2 border-pine pt-4">
                <span
                  className="text-sm font-semibold text-primary"
                  aria-hidden
                >
                  {index + 1}
                </span>
                <h3 className="mt-1 text-lg font-semibold tracking-tight">
                  {title}
                </h3>
                <p className="mt-1.5 leading-relaxed text-muted-foreground">
                  {text}
                </p>
              </li>
            ))}
          </ol>
        </section>

        <section className="grid items-center gap-9 lg:grid-cols-[1fr_1.25fr] lg:gap-14">
          <div>
            <Heading>{names.title}</Heading>
            <Text>{names.text}</Text>
            <ul className="mt-5 space-y-2.5">
              {names.points.map((point) => (
                <li key={point} className="flex gap-2.5 leading-relaxed">
                  <Check
                    className="mt-1 size-4 shrink-0 text-primary"
                    aria-hidden
                  />
                  {point}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <NamesMock texts={names} />
            <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
              {names.check}
            </p>
          </div>
        </section>

        <section>
          <Heading>{versions.title}</Heading>
          <Text>{versions.text}</Text>
          <div className="mt-9 grid gap-x-8 gap-y-12 lg:grid-cols-3">
            <Way title={versions.copies.title} text={versions.copies.text}>
              <CopiesMock texts={versions.copies} />
            </Way>
            <Way title={versions.ai.title} text={versions.ai.text}>
              <SuggestedEdit texts={versions.ai.mock} />
            </Way>
            <Way title={versions.replace.title} text={versions.replace.text}>
              <ReplaceMock texts={versions.replace} />
            </Way>
          </div>
        </section>

        <section className="grid items-center gap-9 lg:grid-cols-[1fr_1.15fr] lg:gap-14">
          <div>
            <Heading>{rest.title}</Heading>
            <Text>{rest.text}</Text>
            <dl className="mt-7 space-y-5">
              {rest.items.map(({ title, text }) => (
                <div key={title} className="border-t border-border pt-4">
                  <dt className="text-lg font-semibold tracking-tight">
                    {title}
                  </dt>
                  <dd className="mt-1 leading-relaxed text-muted-foreground">
                    {text}
                  </dd>
                </div>
              ))}
            </dl>
            <Link
              href={featuresHref}
              className="mt-7 inline-flex items-center gap-2 font-medium text-primary underline underline-offset-4"
            >
              {rest.more}
              <ArrowRight className="size-4 shrink-0" aria-hidden />
            </Link>
          </div>
          <div className="rounded-3xl bg-pine p-5 sm:p-8">
            <OfferMock texts={business.offer} />
          </div>
        </section>
      </div>

      <section id="request" className="bg-mist">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 sm:py-20 lg:grid-cols-[1fr_1.6fr] lg:gap-14">
          <div>
            <Heading>{form.title}</Heading>
            <Text>{form.text}</Text>
            <p className="mt-5 font-semibold">
              <mark className="rounded-sm bg-marker box-decoration-clone px-1.5 py-0.5 text-pine">
                {form.trial}
              </mark>
            </p>
            <h3 className="mt-10 text-lg font-semibold">{notYet.title}</h3>
            <p className="mt-1.5 text-muted-foreground">{notYet.text}</p>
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
