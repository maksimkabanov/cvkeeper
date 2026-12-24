import axios from "axios";
import { isLocale, preferredLocale, type Locale } from "@repo/i18n";
import { preferenceOf, setPreference } from "./features/preferences/preferences";

/** What `openInterface` needs of the browser; tests pass a stand-in. */
export interface Browser {
  location: Pick<Location, "pathname" | "search" | "hash">;
  history: Pick<History, "state" | "replaceState">;
  readonly sessionStorage: Pick<Storage, "getItem" | "setItem">;
  navigator: { readonly languages: readonly string[] };
}

const LOCALIZED_ADDRESS = /^\/([a-z]{2,3})(?:-[a-z]{2,3})?(?=\/workplace(?:\/|$))/i;

/**
 * The language of the interface in this tab, for a reload of the sign-in form: it is not in the address any more and
 * not in an account yet. The privacy policy names it.
 */
const TAB_LANGUAGE = "language";

/** A browser that refuses the storage throws on any use of it. The language is then lost with a reload, no more. */
function rememberInTab(browser: Pick<Browser, "sessionStorage">, locale: Locale) {
  try {
    browser.sessionStorage.setItem(TAB_LANGUAGE, locale);
  } catch {
    // Nothing to do
  }
}

function languageOfTab(browser: Pick<Browser, "sessionStorage">): Locale | undefined {
  try {
    const stored = browser.sessionStorage.getItem(TAB_LANGUAGE);
    return stored !== null && isLocale(stored) ? stored : undefined;
  } catch {
    return undefined;
  }
}

/**
 * Finds the language to open in, and takes it out of the address: a copied link opens in the language of its reader.
 * The site links here with the language of its page (`/ru/workplace/register`), so a visitor goes on in the language
 * they were reading. After the sign-in that of the account takes its place. Call it before the router reads the address.
 */
export function openInterface(browser: Browser): Locale {
  const { location, history, navigator } = browser;
  const [prefix, language] = LOCALIZED_ADDRESS.exec(location.pathname) ?? [];
  if (prefix !== undefined) {
    history.replaceState(history.state, "", location.pathname.slice(prefix.length) + location.search + location.hash);
    const read = language?.toLowerCase();
    if (read !== undefined && isLocale(read)) {
      rememberInTab(browser, read);
      return read;
    }
  }
  return languageOfTab(browser) ?? preferredLocale(navigator.languages);
}

/**
 * The address of the site's home page in `locale`. Without a language, the site shows the one of the browser, so the
 * address names a language only when it is another.
 */
export function homeAddress(locale: Locale, browserLanguages: readonly string[] = navigator.languages): string {
  return locale === preferredLocale(browserLanguages) ? "/" : `/${locale}`;
}

/** Tells the language to the document and to the services: `auth` writes its emails in it. */
export function applyLanguage(locale: Locale) {
  document.documentElement.lang = locale;
  axios.defaults.headers.common["Accept-Language"] = locale;
}

/** The interface has changed to a language, whose texts are there: a reload opens in it. */
export function languageShown(locale: Locale) {
  rememberInTab(window, locale);
  applyLanguage(locale);
}

/** A person chose a language: their account keeps it, now or with the sign-in that follows. */
export function chooseLanguage(locale: Locale) {
  if (preferenceOf("language") !== locale) setPreference("language", locale);
}
