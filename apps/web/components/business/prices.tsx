import type { Locale } from "@repo/i18n";
import { COMPANY_PLANS } from "../../lib/company-plans";
import { eurosOf } from "../../lib/euros";
import { resources } from "../../lib/i18n";

/** What a company pays by its size, and how little that is for a person. */
export function Prices({ locale }: { locale: Locale }) {
  const { form, price } = resources[locale].business;

  return (
    <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
      <h2 className="text-3xl font-semibold tracking-[-0.03em] sm:text-4xl">
        {price.title}
      </h2>
      <p className="mt-4 text-lg leading-relaxed text-muted-foreground">
        {price.text} {form.trial}
      </p>
      <dl className="mt-7 grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-4">
        {COMPANY_PLANS.map(({ id, employees, price: euros }) => (
          <div key={id} className="border-t-2 border-primary pt-4">
            <dt className="text-muted-foreground">
              {price.size.replace("{count}", String(employees))}
            </dt>
            <dd className="mt-1 text-2xl font-semibold tracking-tight">
              {form.price.replace("{price}", eurosOf(locale, euros))}
            </dd>
            <dd className="mt-1 text-muted-foreground">
              {price.person
                .replace("{price}", eurosOf(locale, euros / employees))
                .replace("{count}", String(employees))}
            </dd>
          </div>
        ))}
        <div className="border-t-2 border-border pt-4">
          <dt className="text-muted-foreground">{form.over}</dt>
          <dd className="mt-1 text-2xl font-semibold tracking-tight">
            {form.byAgreement}
          </dd>
        </div>
      </dl>
      <p className="mt-6 text-sm text-muted-foreground">{form.priceNote}</p>
    </section>
  );
}
