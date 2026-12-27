import { type Locale } from "@repo/i18n";
import { resources } from "../lib/i18n";
import { signInPath, signUpPath } from "../lib/site";

/** The end of a page: what someone without an account does next. A line of text, not an appeal. */
export function StartHint({ locale }: { locale: Locale }) {
  const { nav, start } = resources[locale];

  return (
    <section className="border-t border-border">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
        <h2 className="text-xl font-semibold tracking-tight">{start.title}</h2>
        <p className="mt-2 max-w-3xl leading-relaxed text-muted-foreground">
          <a
            href={signUpPath(locale)}
            className="font-medium text-primary underline underline-offset-4"
          >
            {start.link}
          </a>
          {start.text}
        </p>
        <p className="mt-2 text-muted-foreground">
          {start.account}{" "}
          <a
            href={signInPath(locale)}
            className="font-medium text-primary underline underline-offset-4"
          >
            {nav.signIn}
          </a>
        </p>
      </div>
    </section>
  );
}
