import { type ReactNode, useRef } from "react";
import { FileText } from "lucide-react";
import { useTranslation } from "@repo/i18n";
import { APP_VERSION } from "../app-version";
import { homeAddress } from "../language";

type ShellFrameProps = {
  /** Beside the logo. */
  corner: ReactNode;
  /** The sections, with what stands under them. */
  menu: ReactNode;
  /** At the bottom of the menu, at the same place whatever is above it; not on phones. */
  bottom?: ReactNode;
  children: ReactNode;
};

/** A page with its menu: above it on phones, at the left on wider screens. */
export function ShellFrame({ corner, menu, bottom, children }: ShellFrameProps) {
  const { t, locale } = useTranslation();
  const main = useRef<HTMLElement>(null);

  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <a
        href="#content"
        // Without "#content" in the address: a form with unsaved changes takes that for leaving
        onClick={(event) => {
          event.preventDefault();
          main.current?.focus();
        }}
        className="sr-only z-60 rounded-lg bg-primary text-primary-foreground focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:px-4 focus:py-2"
      >
        {t("workplace.skip")}
      </a>
      <aside className="border-b border-border/60 bg-muted/20 md:sticky md:top-0 md:flex md:h-screen md:w-56 md:shrink-0 md:flex-col md:overflow-y-auto md:border-b-0 md:border-r">
        <div className="flex h-14 shrink-0 items-center gap-2 border-b border-border/40 px-4 md:h-16">
          <a
            href={homeAddress(locale)}
            className="flex items-center gap-2 rounded-sm transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <FileText className="size-5 text-primary" />
            <span className="font-bold tracking-tight text-foreground">
              {t("meta.siteName", "CVKeeper")}
            </span>
          </a>
          {corner}
        </div>

        {menu}

        <div className="mt-auto hidden md:block">
          {bottom}
          <p className="px-7 pb-4 text-xs text-muted-foreground">{APP_VERSION}</p>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <main ref={main} id="content" tabIndex={-1} className="flex-1 p-4 outline-none sm:p-6">{children}</main>
        {/* Phones only: on wider screens some pages fill the window exactly, so it is in the sidebar. The space under it is for the feedback button */}
        <footer className="px-4 pb-16 text-center text-xs text-muted-foreground md:hidden">
          {APP_VERSION}
        </footer>
      </div>
    </div>
  );
}
