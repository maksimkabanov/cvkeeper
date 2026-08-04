import { getTranslations } from "next-intl/server";
import { type Locale } from "@/i18n/config";

type SiteFooterProps = {
  locale: Locale;
};

export async function SiteFooter({ locale }: SiteFooterProps) {
  const tHome = await getTranslations({ locale, namespace: "home" });
  const tMeta = await getTranslations({ locale, namespace: "meta" });
  const tFooter = await getTranslations({ locale, namespace: "footer" });

  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-border/60 bg-muted/30">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="mb-8 border-b border-border/40 pb-8 text-center max-w-4xl mx-auto">
          <h4 className="text-xs font-bold tracking-wider text-foreground/70 uppercase">
            {tHome("seoBlockTitle")}
          </h4>
          <p className="mt-3 text-xs text-muted-foreground/60 leading-relaxed text-justify sm:text-center">
            {tHome("seoBlockText")}
          </p>
        </div>

        <div className="flex flex-col gap-2 text-xs text-muted-foreground/70 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {year} {tMeta("siteName")}. {tFooter("rights")}
          </p>
          <p className="hidden sm:block">{tMeta("tagline")}</p>
        </div>
      </div>
    </footer>
  );
}
