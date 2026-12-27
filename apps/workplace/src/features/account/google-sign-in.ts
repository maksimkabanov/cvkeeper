import { AuthService } from "@repo/api-client";
import { isLocale, type Locale } from "@repo/i18n";
import { isInAppBrowser } from "../downloads/model/in-app-browser";

/** What the sign-in form is opened with (`state` of its address): see `auth-pages.ts`. */
export type FormState = { from?: string; resume?: string; googleProblem?: string };

/** Messages for how `api` may bring a person back without a session (`GoogleProblemCode`). `cancelled` needs none. */
const PROBLEMS: Record<string, string> = {
  email: "authCard.google.errorEmail",
  company: "authCard.google.errorCompany",
  other: "authCard.google.errorOther",
  busy: "authCard.errorTooManyAttempts",
  failed: "authCard.google.errorFailed",
};

let offered: Promise<boolean> | undefined;

/**
 * Whether to show the button. Not inside other apps: Google refuses to sign anyone in there. Never rejects: without an
 * answer the form does without the button, and the next one asks again.
 */
export function offersGoogle(userAgent = navigator.userAgent): Promise<boolean> {
  if (isInAppBrowser(userAgent)) return Promise.resolve(false);
  offered ??= AuthService.authControllerSignInOptions().then(
    ({ google }) => google === true,
    () => {
      offered = undefined;
      return false;
    },
  );
  return offered;
}

/** The address that leads to Google and back. A page, not a request: `api` sets a cookie and redirects. */
export const googleAddress = (rememberMe: boolean): string => `/api/auth/google${rememberMe ? "?remember=true" : ""}`;

/** Where to go on after Google. It stays in the tab: the address of a shared resume is a key, and no server may see it. */
const PLACE = "googleReturn";
type Place = Pick<FormState, "from" | "resume"> & { language?: Locale };
type Storage = Pick<globalThis.Storage, "getItem" | "setItem" | "removeItem">;

/** A browser that refuses the storage throws on any use of it. The person then goes on from the profiles, no more. */
function quietly<T>(access: () => T): T | undefined {
  try {
    return access();
  } catch {
    return undefined;
  }
}

/** `language` is one picked on the form, which the account gets as after any other sign-in. */
export function keepPlace({ from, resume, language }: Place, storage: () => Storage = () => sessionStorage): void {
  quietly(() => storage().setItem(PLACE, JSON.stringify({ from, resume, language })));
}

export function forgetPlace(storage: () => Storage = () => sessionStorage): void {
  quietly(() => storage().removeItem(PLACE));
}

/**
 * The state for the sign-in form when `api` has brought the person back from Google (`?google=`), else `undefined`.
 * `signedIn` says whether they come with a session.
 */
export function googleReturnOf(
  search: string,
  storage: () => Storage = () => sessionStorage,
): { signedIn: boolean; language?: Locale; state: FormState } | undefined {
  const outcome = new URLSearchParams(search).get("google");
  if (outcome === null) return undefined;
  const kept = quietly(() => JSON.parse(storage().getItem(PLACE) ?? "{}") as Place) ?? {};
  return {
    signedIn: outcome === "done",
    language: kept.language && isLocale(kept.language) ? kept.language : undefined,
    state: { from: kept.from, resume: kept.resume, googleProblem: PROBLEMS[outcome] },
  };
}
