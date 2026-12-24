import type { Locale } from "@repo/i18n";
import texts from "../locales/start-failed.json";

/**
 * Shown instead of the app when the texts of its language did not load, so it brings its own. It loads the page anew:
 * a browser may keep a failed import, and after a deploy the file has another name.
 */
export function StartFailedPage({ locale }: { locale: Locale }) {
  const { title, text, retry } = texts[locale];

  return (
    <main role="alert" className="flex min-h-dvh flex-col items-center justify-center gap-4 p-4 text-center">
      <h1 className="text-2xl font-bold">{title}</h1>
      <p className="max-w-md">{text}</p>
      <button
        type="button"
        onClick={() => window.location.reload()}
        className="h-11 cursor-pointer rounded-lg bg-primary px-5 font-medium text-primary-foreground"
      >
        {retry}
      </button>
    </main>
  );
}
