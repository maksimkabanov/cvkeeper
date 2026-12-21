import axios from "axios";
import { defaultLocale, isLocale } from "@repo/i18n";

/**
 * Names the language of the interface in every request, in place of the browser's own: `auth` writes its emails in it.
 * Once per document is enough, as another language is another document (`main.tsx`).
 */
export function sendInterfaceLanguage(pathname = window.location.pathname) {
  axios.defaults.headers.common["Accept-Language"] = pathname.split("/").find(isLocale) ?? defaultLocale;
}
