import { type Locale } from "@repo/i18n";
import { resources } from "../../lib/i18n";
import { LiveExample } from "./live-example";

/** What a system that keeps everything gives with every next vacancy, and one resume in three versions. */
export function OnePlace({ locale }: { locale: Locale }) {
  const { place, example } = resources[locale].home;

  return (
    <section className="bg-pine text-white">
      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-x-14 gap-y-8 px-4 py-10 sm:px-6 sm:py-14 lg:grid-cols-2">
        <div>
          <h2 className="text-3xl font-semibold tracking-[-0.03em] sm:text-4xl">
            {place.title}
          </h2>
          <p className="mt-4 text-lg leading-relaxed text-white/80">
            {place.text}
          </p>
          <dl className="mt-7">
            {place.items.map(({ title, text }) => (
              <div key={title} className="border-t border-white/20 py-4">
                <dt className="text-lg font-semibold tracking-tight">
                  {title}
                </dt>
                <dd className="mt-1 leading-relaxed text-white/75">{text}</dd>
              </div>
            ))}
          </dl>
        </div>
        <LiveExample texts={example} />
      </div>
    </section>
  );
}
