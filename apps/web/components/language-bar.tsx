import { type Locale } from "@repo/i18n";
import { getTranslations } from "../lib/i18n";
import { LanguageLinks } from "./language-links";

/** The languages in one line at the very top. It scrolls away, while the header under it stays. */
export function LanguageBar({ locale }: { locale: Locale }) {
  const t = getTranslations({ locale, namespace: "nav" });

  return (
    <nav aria-label={t("language")} className="bg-mist">
      <LanguageLinks
        current={locale}
        className="mx-auto flex max-w-6xl justify-between px-3 text-[13px] min-[360px]:px-2 sm:justify-end sm:gap-2 sm:px-4"
        linkClassName="block rounded-md px-1 py-2 min-[360px]:px-2 leading-5 text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset aria-[current=true]:font-medium aria-[current=true]:text-primary"
      />
    </nav>
  );
}
