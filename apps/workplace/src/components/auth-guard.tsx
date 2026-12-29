import React, {
  Fragment,
  Suspense,
  createContext,
  lazy,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { flushSync } from "react-dom";
import { Navigate, useLocation, useNavigate } from "react-router";
import { AuthService } from "@repo/api-client";
import { onSessionLost } from "@repo/api-client/refresh-on-unauthorized";
import { countSignUpForm } from "@repo/api-client/site-counts";
import {
  AuthCard,
  type AuthPage,
  type AuthSubmitData,
  type AuthSubmitResult,
  type ResetPasswordData,
} from "@repo/ui/components/auth-card";
import { useTranslation, type Locale } from "@repo/i18n";
import { Captcha, type CaptchaHandle } from "@repo/ui/components/captcha";
import { CaptchaError } from "@repo/ui/lib/captcha-token";
import {
  availableAtText,
  limitRefusalOf,
} from "../features/account/limit-refusal";
import {
  AUTH_PATHS,
  authPageOf,
  destinationOf,
  sharedResumeOf,
  signedOutRedirect,
} from "../features/account/auth-pages";
import {
  flushPreferences,
  forgetPreferences,
  loadPreferences,
  LOAD_TIMEOUT_MS,
  preferenceOf,
  setPreference,
  within,
} from "../features/preferences/preferences";
import { loadPage } from "../features/lazy-pages/load-page";
import { joinCodeOf } from "../features/company/join-problem";
import { invitationCodeOf } from "../features/plans/model/invitation";
import {
  forgetPlace,
  type FormState,
  googleAddress,
  googleReturnOf,
  keepPlace,
  offersGoogle,
} from "../features/account/google-sign-in";
import { loadAccount, type Account } from "../features/account/load-account";
import { hasUnsaved } from "../features/unsaved/ask-to-leave";
import { usePageTitle } from "../features/page-title/use-page-title";
import { format } from "../features/profile-data/i18n";
import { homeAddress } from "../language";
import { HomeLink } from "./home-link";
import { LanguagePicker } from "./language-picker";
import { SessionLostDialog, type AuthHandlers } from "./session-lost-dialog";

const InvitationWelcome = lazy(() =>
  loadPage(() => import("../pages/invitation").then((page) => ({ default: page.InvitationWelcome }))),
);

const JoinPage = lazy(() => loadPage(() => import("../pages/join").then((page) => ({ default: page.JoinPage }))));

type SignInWays = Pick<Account, "google" | "noPassword">;

export type AuthContextValue = {
  accountId: string;
  /** As given at the sign-up: what the first resume of the person starts with. */
  person: { name: string; email: string };
  /** Shows the admin switch and pages; every admin route of the server checks the access itself. */
  isAdmin: boolean;
  /** Rare tools an admin gave the account, as JSON of a profile. They decide only what is shown. */
  features: NonNullable<Account["features"]>;
  /** A company made the account for its employee, and only it changes the email or deletes the account. */
  ofCompany: boolean;
  /** Whether the owner can sign in with Google. */
  google: boolean;
  /** The account was made by a sign-in with Google and has no password yet. */
  noPassword: boolean;
  /** Tells the app how the owner can sign in now. */
  setSignIn: (now: SignInWays) => void;
  /** Plans given to the account that the person was not told about when the app opened. */
  newPlans?: Account["newPlans"];
  /** Ends the session on the server and returns to the sign-in card. */
  logout: () => Promise<void>;
  /**
   * Deletes the account and returns to the sign-in card. Rejects with the
   * API error, still signed in, when the server refuses.
   */
  deleteAccount: (password: string) => Promise<void>;
};

/** Exported for tests: the app reads it with `useAuth`. */
export const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthGuard");
  return context;
}

/**
 * `lost`: it ended while a page was open. The page stays under the sign-in,
 * as it may hold unsaved changes.
 */
type Session = "checking" | "signedOut" | "signedIn" | "lost";

/** After a sign-in an outage is waited out only so long, or the form would hang without a word. */
const ACCOUNT_TIMEOUT_MS = 10_000;

/** The form waits so long for the button of Google, or it would jump under the finger. */
const GOOGLE_TIMEOUT_MS = 1_500;

const loadSiteKey = async () => (await AuthService.authControllerCaptchaConfig()).siteKey;

/** HTTP status of a failed API call, if it has one. */
function statusOf(err: unknown): number | undefined {
  const e = err as { status?: number; response?: { status?: number } } | null;
  return e?.status ?? e?.response?.status;
}

/** `checkSpam` of the 403 of a sign-in whose email is not verified yet. */
function checkSpamOf(err: unknown): boolean {
  const e = err as { body?: { checkSpam?: unknown } } | null;
  return e?.body?.checkSpam === true;
}

/** The company of the account has stopped it: also a 403 of a sign-in. */
function isDeactivated(err: unknown): boolean {
  const e = err as { body?: { code?: unknown } } | null;
  return e?.body?.code === "ACCOUNT_DEACTIVATED";
}

const TITLES: Record<AuthPage, string> = {
  login: "authCard.loginTitle",
  register: "authCard.registerTitle",
  forgot: "authCard.forgotTitle",
};

/** Above the forms and the invitations, which have no menu. */
function AuthHeader() {
  return (
    <div className="flex w-full items-center justify-between gap-4">
      <HomeLink />
      <LanguagePicker />
    </div>
  );
}

/** An invitation, outside of the pages of an account. */
function InvitedPage({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col items-center gap-4 bg-mist p-4">
      <AuthHeader />
      <main className="my-auto w-full max-w-lg">
        <Suspense fallback={null}>{children}</Suspense>
      </main>
    </div>
  );
}

/** A component, as the guard itself must not name the tab over the page it lets through. */
function AuthPageTitle({ page }: { page: AuthPage }) {
  const { t } = useTranslation();
  usePageTitle(t(TITLES[page]));
  return null;
}

/**
 * Lets only signed-in users through. The forms have addresses of their own
 * (`AUTH_PATHS`); a page that needs a sign-in shows it at its own address and
 * opens there afterwards.
 */
export function AuthGuard({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session>("checking");
  /** Whose pages are open; stays while the session is lost. */
  const [account, setAccount] = useState<Account>();
  /** Changes to open the pages anew. */
  const [visit, setVisit] = useState(0);
  /** The session cannot be checked: the service does not answer. */
  const [unreachable, setUnreachable] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const captcha = useRef<CaptchaHandle>(null);
  const { t, locale, setLocale } = useTranslation();
  const [google, setGoogle] = useState(false);
  const back = authPageOf(location.pathname) && googleReturnOf(location.search);
  /** Of the form left for Google: a new account keeps it, as after any other sign-in. */
  const [languageBeforeGoogle] = useState(() => (back?.signedIn ? locale : undefined));
  /** Picked on that form, which is a choice for the account. */
  const [pickedBeforeGoogle] = useState(() => back?.language);

  /** Loads the preferences and goes on in the language of the account, if it has one; if not, it keeps `formLanguage`. */
  const applyPreferences = useCallback(async (formLanguage?: Locale) => {
    await loadPreferences(formLanguage);
    const language = preferenceOf("language");
    // Its texts first, or the pages would open in another language. When they are late or do not load, the pages open
    // without them, and change to it once they come
    if (language) await within(setLocale(language), LOAD_TIMEOUT_MS);
  }, [setLocale]);

  // Check the current session on load. The preferences are asked for at the same
  // time, so the pages have them from the start and ask for a list only once.
  useEffect(() => {
    const page = new AbortController();
    const pickAgain = () => {
      forgetPreferences();
      if (pickedBeforeGoogle) setPreference("language", pickedBeforeGoogle);
    };
    const load = () => {
      pickAgain();
      return applyPreferences(languageBeforeGoogle);
    };
    let preferences = load();
    let lost = false;
    const check = async () => {
      const found = await loadAccount(page.signal, (times) => {
        lost = true;
        // One lost request is no news
        setUnreachable(times > 1);
      });
      if (page.signal.aborted) return;
      if (!found) {
        // They may have come although `/me` failed; the form is for anyone
        pickAgain();
        const offered = await within(offersGoogle(), GOOGLE_TIMEOUT_MS);
        if (page.signal.aborted) return;
        setGoogle(offered === true);
        setSession("signedOut");
        return;
      }
      // Asked for while the service was away
      if (lost) preferences = load();
      await preferences;
      if (page.signal.aborted) return;
      setAccount(found);
      setSession("signedIn");
    };
    // Rejects only when the page is gone
    check().catch(() => undefined);
    return () => page.abort();
  }, [applyPreferences, languageBeforeGoogle, pickedBeforeGoogle]);

  useEffect(() => {
    if (session === "signedIn") forgetPlace();
    if (session === "signedOut" || session === "lost") void offersGoogle().then(setGoogle);
  }, [session]);

  const setSignIn = useCallback(
    ({ google, noPassword }: SignInWays) => setAccount((known) => known && { ...known, google, noPassword }),
    [],
  );

  // Any request may be the one that finds the session gone
  useEffect(
    () => onSessionLost(() => setSession((now) => (now === "signedIn" ? "lost" : now))),
    [],
  );

  // A change made just before the page is closed or reloaded
  useEffect(() => {
    window.addEventListener("pagehide", flushPreferences);
    return () => window.removeEventListener("pagehide", flushPreferences);
  }, []);

  /** The account signed in now; `undefined` also when there is no answer in time. */
  const currentAccount = () =>
    loadAccount(AbortSignal.timeout(ACCOUNT_TIMEOUT_MS), () => undefined).catch(
      () => undefined,
    );

  /** Opens the workplace after a sign-in. */
  const enter = async () => {
    const [found] = await Promise.all([
      currentAccount(),
      applyPreferences(locale),
    ]);
    if (!found) throw generic();
    setAccount(found);
    setSession("signedIn");
  };

  /** Goes on with the page of a lost session, or without it when `found` is someone else. */
  const goOn = async (found: Account) => {
    if (found.id === account?.id) {
      // The page may show the error of the very request that found the session gone
      if (!hasUnsaved()) setVisit((count) => count + 1);
      setAccount(found);
      setSession("signedIn");
      return;
    }
    leave();
    await enter();
  };

  const afterSignIn = async () => {
    if (session !== "lost") return enter();
    const found = await currentAccount();
    if (!found) throw generic();
    await goOn(found);
  };

  const checkOtherTabs = async () => {
    const found = await currentAccount();
    if (found) await goOn(found);
  };

  /**
   * Error for the mail of the day being used up, with when it goes out again;
   * `undefined` for any other failure. `key` is the message for a sign-up.
   */
  const mailLimit = (err: unknown, key = "authCard.errorMailLimit") => {
    const refusal = limitRefusalOf(err);
    if (refusal?.kind !== "mail") return undefined;
    return new Error(
      format(t(key), { date: availableAtText(refusal.availableAt, locale) }),
    );
  };

  /** Error for a failed call: a limit, rate limited, or something went wrong. */
  const generic = (err?: unknown) =>
    mailLimit(err) ??
    (statusOf(err) === 429
      ? new Error(
          t(
            "authCard.errorTooManyAttempts",
            "Too many attempts. Please wait a minute and try again.",
          ),
        )
      : new Error(t("authCard.errorGeneric", "Something went wrong.")));
  const invalidCode = () =>
    new Error(t("authCard.errorInvalidCode", "Invalid or expired code"));

  const handleAuthSubmit = async (
    data: AuthSubmitData,
    isLogin: boolean,
  ): Promise<AuthSubmitResult> => {
    try {
      if (isLogin) {
        await AuthService.authControllerLogin({
          email: data.email,
          password: data.password,
          rememberMe: data.rememberMe,
        });
        await afterSignIn();
        return;
      }
      const { checkSpam } = await AuthService.authControllerRegister({
        name: data.name || "",
        email: data.email,
        password: data.password,
        captchaToken: await captcha.current?.getToken(),
      });
      // "Remember me" is applied when the code is confirmed
      return { checkSpam };
    } catch (err) {
      const status = statusOf(err);
      // The token is used up or never came: get a new one for the next try
      if (!isLogin) captcha.current?.reset();
      if (err instanceof CaptchaError || (!isLogin && status === 403)) {
        throw new Error(t("authCard.errorCaptcha"));
      }
      if (isLogin && isDeactivated(err)) throw new Error(t("authCard.errorDeactivated"));
      // The email is not verified yet: the server has sent a new code
      if (isLogin && status === 403) return { checkSpam: checkSpamOf(err) };
      if (isLogin && status === 401) {
        throw new Error(
          t("authCard.errorInvalid", "Invalid email or password"),
        );
      }
      if (!isLogin) {
        const full = mailLimit(err, "authCard.errorSignupLimit");
        if (full) throw full;
      }
      if (!isLogin && status === 409) {
        throw new Error(t("authCard.errorEmailExists", "Email already taken"));
      }
      throw generic(err);
    }
  };

  const handleVerifyEmail = async (
    email: string,
    code: string,
    rememberMe: boolean,
  ) => {
    try {
      await AuthService.authControllerVerifyEmail({ email, code, rememberMe });
    } catch (err) {
      throw statusOf(err) === 400 ? invalidCode() : generic(err);
    }
    await afterSignIn();
  };

  const handleResendCode = async (email: string) => {
    try {
      return await AuthService.authControllerResendVerification({ email });
    } catch (err) {
      throw generic(err);
    }
  };

  const handleForgotPassword = async (email: string) => {
    try {
      return await AuthService.authControllerForgotPassword({ email });
    } catch (err) {
      throw generic(err);
    }
  };

  const handleResetPassword = async (data: ResetPasswordData) => {
    try {
      await AuthService.authControllerResetPassword({
        email: data.email,
        code: data.code,
        password: data.password,
      });
    } catch (err) {
      throw statusOf(err) === 400 ? invalidCode() : generic(err);
    }
    // The reset signs out every device: sign in here with the new password
    await handleAuthSubmit(
      {
        email: data.email,
        password: data.password,
        rememberMe: data.rememberMe,
      },
      true,
    );
  };

  /**
   * Shows the sign-in at its own address: leaving was the user's choice, so
   * the next sign-in does not return to the page that was open.
   */
  const leave = () => {
    forgetPreferences();
    // The page goes first, or its unsaved changes would hold the navigation back
    flushSync(() => {
      setSession("signedOut");
      setAccount(undefined);
    });
    navigate(AUTH_PATHS.login, { replace: true });
  };

  const logout = async () => {
    flushPreferences();
    try {
      await AuthService.authControllerLogout();
    } finally {
      // Even if the request failed, leave the workplace: the cookies may be gone
      leave();
    }
  };

  const deleteAccount = async (password: string) => {
    await AuthService.authControllerDeleteAccount({ password });
    leave();
  };

  const handlers: AuthHandlers = {
    onSubmit: handleAuthSubmit,
    onVerifyEmail: handleVerifyEmail,
    onResendCode: handleResendCode,
    onForgotPassword: handleForgotPassword,
    onResetPassword: handleResetPassword,
    googleAddress: google ? googleAddress : undefined,
  };

  const authPage = authPageOf(location.pathname);
  const sharedResume = sharedResumeOf(location);
  const toResume = session === "signedIn" && sharedResume !== undefined;

  // A page of the site, out of reach of the router
  useEffect(() => {
    if (toResume) window.location.replace(sharedResume);
  }, [toResume, sharedResume]);

  const showsSignUp = session === "signedOut" && authPage === "register";
  useEffect(() => {
    if (showsSignUp) countSignUpForm();
  }, [showsSignUp]);

  // Before anything reads the address: the form goes on as if it had not been left
  if (back) return <Navigate to={AUTH_PATHS.login} state={back.state} replace />;

  // Spinner while the session is being checked, or the resume opens
  if (session === "checking" || toResume) {
    return (
      <div className="flex h-screen flex-col items-center justify-center gap-4 p-4 text-center">
        <div className="size-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
        <p role="status" className="text-sm text-muted-foreground">
          {unreachable && session === "checking" && t("authCard.unreachable")}
        </p>
      </div>
    );
  }

  const joinCode = joinCodeOf(location);
  if (joinCode !== undefined) {
    return (
      <InvitedPage>
        <JoinPage key={joinCode} code={joinCode} signedInAs={account?.email} />
      </InvitedPage>
    );
  }

  if (session === "signedOut" || !account) {
    const redirect = signedOutRedirect(location);
    if (redirect) {
      return (
        <Navigate to={redirect.to} state={{ from: redirect.from }} replace />
      );
    }
    const page = authPage ?? "login";
    const { googleProblem } = (location.state ?? {}) as FormState;
    const invitation = invitationCodeOf(location.pathname);
    // What it offers comes before the forms, which lead back here
    if (invitation) {
      return (
        <InvitedPage>
          <InvitationWelcome code={invitation} />
        </InvitedPage>
      );
    }
    return (
      <div className="flex min-h-screen flex-col items-center gap-4 bg-mist p-4">
        <AuthPageTitle page={page} />
        <AuthHeader />
        <main className="my-auto flex w-full justify-center">
          <AuthCard
            {...handlers}
            homeUrl={homeAddress(locale)}
            onGoogle={() =>
              keepPlace({
                from: destinationOf(location),
                resume: sharedResume,
                // Before a sign-in there is only one that was picked
                language: preferenceOf("language"),
              })
            }
            initialError={googleProblem && t(googleProblem)}
            page={page}
            onPageChange={(next) =>
              navigate(AUTH_PATHS[next], {
                // Not in the address: the sign-up form runs a script of Cloudflare
                state: { from: destinationOf(location), resume: sharedResume },
              })
            }
            captcha={<Captcha ref={captcha} locale={locale} loadSiteKey={loadSiteKey} />}
          />
        </main>
      </div>
    );
  }

  // Signed in just now, or already when the form was opened
  if (authPage) return <Navigate to={destinationOf(location)} replace />;

  return (
    <AuthContext.Provider
      value={{
        accountId: account.id,
        person: { name: account.name, email: account.email },
        isAdmin: account.admin === true,
        features: account.features ?? [],
        ofCompany: account.ofCompany === true,
        google: account.google === true,
        noPassword: account.noPassword === true,
        setSignIn,
        newPlans: account.newPlans,
        logout,
        deleteAccount,
      }}
    >
      <Fragment key={visit}>{children}</Fragment>
      {session === "lost" && (
        <SessionLostDialog
          email={account.email}
          handlers={handlers}
          // Fails only once the sign-in form is there instead, to try again
          onReturn={() => void checkOtherTabs().catch(() => undefined)}
        />
      )}
    </AuthContext.Provider>
  );
}
