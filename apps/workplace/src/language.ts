import axios from "axios";
import { isLocale, languageCookie, LANGUAGE_COOKIE, preferredLocale, type Locale } from "@repo/i18n";
import { preferenceOf, setPreference } from "./features/preferences/preferences";

/** What `openInterface` needs of the browser; tests pass a stand-in. */
export interface Browser {
  location: Pick<Location, "pathname" | "search" | "hash">;
  history: Pick<History, "state" | "replaceState">;
  document: { cookie: string };
  navigator: { readonly languages: readonly string[] };
}

const LOCALIZED_ADDRESS = /^\/([a-z]{2,3})(?:-[a-z]{2,3})?(?=\/workplace(?:\/|$))/i;

function chosenLanguage(cookies: string): Locale | undefined {
  const pair = cookies.split("; ").find((cookie) => cookie.startsWith(`${LANGUAGE_COOKIE}=`));
  const value = pair?.slice(LANGUAGE_COOKIE.length + 1);
  return value !== undefined && isLocale(value) ? value : undefined;
}

/**
 * Finds the language to open in, and takes it out of the address: a copied link opens in the language of its reader.
 * The site links here with the language of its page (`/ru/workplace/register`), so who never chose one goes on in the
 * language they were reading. Call it before the router reads the address.
 */
export function openInterface({ location, history, document, navigator }: Browser): Locale {
  const chosen = chosenLanguage(document.cookie);
  const [prefix, language] = LOCALIZED_ADDRESS.exec(location.pathname) ?? [];
  if (prefix === undefined) return preferredLocale(chosen, navigator.languages);

  history.replaceState(history.state, "", location.pathname.slice(prefix.length) + location.search + location.hash);

  const read = language?.toLowerCase();
  if (chosen === undefined && read !== undefined && isLocale(read)) {
    document.cookie = languageCookie(read);
    return read;
  }
  return preferredLocale(chosen, navigator.languages);
}

/** Tells the language to the document and to the services: `auth` writes its emails in it. */
export function applyLanguage(locale: Locale) {
  document.documentElement.lang = locale;
  axios.defaults.headers.common["Accept-Language"] = locale;
}

/**
 * The interface changes to a language: one a person chose, which their account keeps, or the one it kept. The cookie
 * takes it to the site and the sign-in form, which do not know the account.
 */
export function chooseLanguage(locale: Locale) {
  document.cookie = languageCookie(locale);
  applyLanguage(locale);
  if (preferenceOf("language") !== locale) setPreference("language", locale);
}
