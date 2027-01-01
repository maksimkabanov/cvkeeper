import Link from "next/link";
import { type Locale } from "@repo/i18n";
import { getLocalizedHref } from "@repo/ui/lib/utils";
import { resources } from "../../lib/i18n";

/** What is free, what an active search may ask for, and whose the data is. */
export function Price({ locale }: { locale: Locale }) {
  const { title, plans, data, link } = resources[locale].home.price;

  return (
    <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
      <h2 className="text-3xl font-semibold tracking-[-0.03em] sm:text-4xl">
        {title}
      </h2>
      <dl className="mt-7 grid gap-x-14 gap-y-7 md:grid-cols-2">
        {plans.map(({ name, price, text }) => (
          <div key={name} className="border-t-2 border-primary pt-4">
            <dt className="text-xl font-semibold tracking-tight">{name}</dt>
            <dd className="mt-1 font-medium text-primary">{price}</dd>
            <dd className="mt-2 leading-relaxed text-muted-foreground">
              {text}
            </dd>
          </div>
        ))}
      </dl>
      <p className="mt-8 max-w-3xl leading-relaxed text-muted-foreground">
        {data}{" "}
        <Link
          href={getLocalizedHref("privacy", locale)}
          className="font-medium text-primary underline underline-offset-4"
        >
          {link}
        </Link>
      </p>
    </section>
  );
}
