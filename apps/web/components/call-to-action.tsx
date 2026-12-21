import { ArrowRight } from "lucide-react";
import { type Locale } from "@repo/i18n";
import { resources } from "../lib/i18n";
import { signUpPath } from "../lib/site";
import { buttonClass } from "./button-link";

/** The band that closes the home, templates and about pages. */
export function CallToAction({ locale }: { locale: Locale }) {
  const { home, nav } = resources[locale];

  return (
    <section className="mx-auto max-w-6xl px-4 pb-14 sm:px-6 sm:pb-16">
      <div className="rounded-3xl bg-primary px-6 py-10 text-center text-white sm:py-12">
        <h2 className="mx-auto max-w-2xl text-3xl font-semibold tracking-[-0.03em] sm:text-4xl">
          {home.cta.title}
        </h2>
        <p className="mx-auto mt-4 max-w-xl text-lg text-white/85">
          {home.cta.text}
        </p>
        <a href={signUpPath(locale)} className={buttonClass("light", "mt-6")}>
          {nav.create}
          <ArrowRight className="size-4" aria-hidden />
        </a>
      </div>
    </section>
  );
}
