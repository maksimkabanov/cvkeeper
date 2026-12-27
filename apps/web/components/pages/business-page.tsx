import Link from "next/link";
import { type Locale } from "@repo/i18n";
import { getLocalizedHref } from "@repo/ui/lib/utils";
import {
  EyeOff,
  Files,
  Link2,
  type LucideIcon,
  Minus,
  Palette,
  Sparkles,
  UserCheck,
} from "lucide-react";
import {
  businessFunctions,
  type BusinessFunctionId,
} from "../../lib/functions";
import { resources } from "../../lib/i18n";
import { breadcrumbJsonLd } from "../../lib/structured-data";
import { NamesMock } from "../business/names-mock";
import { OfferMock } from "../business/offer-mock";
import { RequestForm } from "../business/request-form";
import { ReviewMock } from "../business/review-mock";
import { StyleMock } from "../business/style-mock";
import { UploadMock } from "../business/upload-mock";
import { buttonClass } from "../button-link";
import { FaqList } from "../faq-list";
import { FunctionList } from "../function-list";
import { Drawing, FunctionSections } from "../function-sections";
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

const ICONS: Record<BusinessFunctionId, LucideIcon> = {
  "company-anonymous": EyeOff,
  "company-style": Palette,
  "company-upload": Files,
  "company-tailor": Sparkles,
  "company-offers": Link2,
  "company-approvals": UserCheck,
};

/** What cvkeeper does for a company that offers its people to clients, and the request for a plan. */
export function BusinessPage({ locale }: { locale: Locale }) {
  const { business, home } = resources[locale];
  const { notYet, form, faq } = business;
  const functions = businessFunctions(locale);
  const featuresHref = getLocalizedHref("business/features", locale);

  return (
    <>
      <JsonLd data={breadcrumbJsonLd(locale, "business")} />
      <section className="bg-pine text-white">
        <div className="mx-auto grid max-w-6xl items-center gap-8 px-4 py-7 sm:px-6 sm:py-7 lg:grid-cols-[1.1fr_1fr] lg:gap-14">
          <div>
            <h1 className="text-4xl leading-[1.06] font-semibold tracking-[-0.04em] sm:text-5xl lg:text-[3.5rem]">
              {business.title}{" "}
              <span className="text-marker">{business.titleAccent}</span>
            </h1>
            <p className="mt-4 max-w-xl text-lg leading-snug text-white/80 sm:mt-5 sm:text-xl sm:leading-relaxed">
              {business.intro}
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-x-7 gap-y-4 sm:mt-8">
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
                className="font-medium underline underline-offset-4 max-sm:hidden"
              >
                {business.more}
              </Link>
            </div>
            <p className="mt-3 text-sm text-white/70 sm:mt-4">
              {business.status}
            </p>
          </div>
          <FunctionList
            label={business.list}
            functions={functions}
            icons={ICONS}
          />
        </div>
      </section>

      <FunctionSections
        functions={functions}
        moreLabel={home.more}
        pictures={{
          "company-anonymous": (
            <div aria-hidden>
              <NamesMock texts={business.names} />
            </div>
          ),
          "company-style": (
            <Drawing dark>
              <StyleMock texts={business.style} />
            </Drawing>
          ),
          "company-upload": (
            <Drawing>
              <UploadMock texts={business.upload} />
            </Drawing>
          ),
          "company-tailor": (
            <Drawing>
              <SuggestedEdit texts={business.versions.ai.mock} />
            </Drawing>
          ),
          "company-offers": (
            <Drawing dark>
              <OfferMock texts={business.offer} />
            </Drawing>
          ),
          "company-approvals": (
            <Drawing>
              <ReviewMock texts={business.features.review} />
            </Drawing>
          ),
        }}
      />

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
