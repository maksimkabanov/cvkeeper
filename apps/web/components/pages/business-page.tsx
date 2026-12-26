import { type Locale } from "@repo/i18n";
import { getLocalizedHref } from "@repo/ui/lib/utils";
import { Check, Minus } from "lucide-react";
import { resources } from "../../lib/i18n";
import { breadcrumbJsonLd } from "../../lib/structured-data";
import { NamesMock } from "../business/names-mock";
import { OfferMock } from "../business/offer-mock";
import { RequestForm } from "../business/request-form";
import { buttonClass } from "../button-link";
import { FaqList } from "../faq-list";
import { JsonLd } from "../json-ld";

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

/** What cvkeeper does for a company that offers its people to clients, and the request for a plan. */
export function BusinessPage({ locale }: { locale: Locale }) {
  const { business } = resources[locale];
  const { flow, names, team, notYet, form, faq } = business;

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
            <a
              href="#request"
              className={buttonClass(
                "primary",
                "mt-8 bg-marker text-pine hover:bg-white focus-visible:ring-white/60",
              )}
            >
              {business.cta}
            </a>
            <p className="mt-4 text-sm text-white/70">{business.status}</p>
          </div>
          <OfferMock texts={business.offer} />
        </div>
      </section>

      <div className="mx-auto max-w-6xl space-y-16 px-4 py-12 sm:space-y-24 sm:px-6 sm:py-20">
        <section>
          <Heading>{flow.title}</Heading>
          <Text>{flow.text}</Text>
          <ol className="mt-9 grid gap-x-8 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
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
          <Heading>{team.title}</Heading>
          <Text>{team.text}</Text>
          <dl className="mt-9 grid gap-x-10 gap-y-6 md:grid-cols-3">
            {team.roles.map(({ title, text }) => (
              <div key={title} className="border-t border-border pt-4">
                <dt className="text-lg font-semibold tracking-tight">
                  {title}
                </dt>
                <dd className="mt-1.5 leading-relaxed text-muted-foreground">
                  {text}
                </dd>
              </div>
            ))}
          </dl>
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
