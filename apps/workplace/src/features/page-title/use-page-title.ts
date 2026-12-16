import { useEffect } from "react";
import { useTranslation } from "@repo/i18n";

const SITE_NAME = "cvkeeper";

/** The title of the browser tab on a page, in the form the pages of `apps/web` use. */
export const pageTitle = (name: string) => `${name.trim()} | ${SITE_NAME}`;

/**
 * Names the browser tab after the page. While the name is unknown (empty), and after the page is left, the tab has the
 * title the document was served with (`localized-pages.ts`).
 */
export function usePageTitle(name: string) {
  const { t } = useTranslation();
  const served = t("linkPreview.title");

  useEffect(() => {
    document.title = name.trim() ? pageTitle(name) : served;
    return () => {
      document.title = served;
    };
  }, [name, served]);
}
