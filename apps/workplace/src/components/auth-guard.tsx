import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { flushSync } from "react-dom";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { AuthService } from "@repo/api-client";
import {
  AuthCard,
  type AuthPage,
  type AuthSubmitData,
  type AuthSubmitResult,
  type ResetPasswordData,
} from "@repo/ui/components/auth-card";
import { LanguageSelector } from "@repo/ui/components/language-selector";
import { useTranslation, type Locale } from "@repo/i18n";
import {
  SignupCaptcha,
  type SignupCaptchaHandle,
} from "../features/captcha/signup-captcha";
import { CaptchaError } from "../features/captcha/token-source";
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
  preferenceOf,
} from "../features/preferences/preferences";
import { loadAccount } from "../features/account/load-account";
import { usePageTitle } from "../features/page-title/use-page-title";
import { format } from "../features/profile-data/i18n";
import { homeAddress } from "../language";

type AuthContextValue = {
  /** Shows the admin link and pages; every admin route of the server checks the access itself. */
  isAdmin: boolean;
  /** Ends the session on the server and returns to the sign-in card. */
  logout: () => Promise<void>;
  /**
   * Deletes the account and returns to the sign-in card. Rejects with the
   * API error, still signed in, when the server refuses.
   */
  deleteAccount: (password: string) => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthGuard");
  return context;
}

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

const TITLES: Record<AuthPage, string> = {
  login: "authCard.loginTitle",
  register: "authCard.registerTitle",
  forgot: "authCard.forgotTitle",
};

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
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  /** The session cannot be checked: the service does not answer. */
  const [unreachable, setUnreachable] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const captcha = useRef<SignupCaptchaHandle>(null);
  const { t, locale, setLocale } = useTranslation();

  /** Loads the preferences and goes on in the language of the account, if it has one; if not, it keeps `formLanguage`. */
  const applyPreferences = useCallback(async (formLanguage?: Locale) => {
    await loadPreferences(formLanguage);
    const language = preferenceOf("language");
    if (language) setLocale(language);
  }, [setLocale]);

  // Check the current session on load. The preferences are asked for at the same
  // time, so the pages have them from the start and ask for a list only once.
  useEffect(() => {
    const page = new AbortController();
    let preferences = applyPreferences();
    let lost = false;
    const check = async () => {
      const account = await loadAccount(page.signal, (times) => {
        lost = true;
        // One lost request is no news
        setUnreachable(times > 1);
      });
      if (page.signal.aborted) return;
      if (!account) {
        // They may have come although `/me` failed; the form is for anyone
        forgetPreferences();
        setIsAuthenticated(false);
        return;
      }
      // Asked for while the service was away
      if (lost) preferences = applyPreferences();
      await preferences;
      if (page.signal.aborted) return;
      setIsAdmin(account.admin === true);
      setIsAuthenticated(true);
    };
    // Rejects only when the page is gone
    check().catch(() => undefined);
    return () => page.abort();
  }, [applyPreferences]);

  // A change made just before the page is closed or reloaded
  useEffect(() => {
    window.addEventListener("pagehide", flushPreferences);
    return () => window.removeEventListener("pagehide", flushPreferences);
  }, []);

  /** Opens the workplace after a sign-in. Without an answer, only the admin pages are missing. */
  const enter = async () => {
    const [account] = await Promise.all([
      AuthService.authControllerMe().catch(() => undefined),
      applyPreferences(locale),
    ]);
    setIsAdmin(account?.admin === true);
    setIsAuthenticated(true);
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
        await enter();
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
    await enter();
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
    flushSync(() => setIsAuthenticated(false));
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

  const authPage = authPageOf(location.pathname);
  const sharedResume = sharedResumeOf(location);
  const toResume = isAuthenticated === true && sharedResume !== undefined;

  // A page of the site, out of reach of the router
  useEffect(() => {
    if (toResume) window.location.replace(sharedResume);
  }, [toResume, sharedResume]);

  // Spinner while the session is being checked, or the resume opens
  if (isAuthenticated === null || toResume) {
    return (
      <div className="flex h-screen flex-col items-center justify-center gap-4 p-4 text-center">
        <div className="size-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
        <p role="status" className="text-sm text-muted-foreground">
          {unreachable && isAuthenticated === null && t("authCard.unreachable")}
        </p>
      </div>
    );
  }

  if (!isAuthenticated) {
    const redirect = signedOutRedirect(location);
    if (redirect) {
      return (
        <Navigate to={redirect.to} state={{ from: redirect.from }} replace />
      );
    }
    const page = authPage ?? "login";
    return (
      <div className="flex min-h-screen flex-col items-center gap-4 bg-muted/30 p-4">
        <AuthPageTitle page={page} />
        <div className="self-end">
          <LanguageSelector label={t("account.language.title")} />
        </div>
        <div className="my-auto flex w-full justify-center">
          <AuthCard
            onSubmit={handleAuthSubmit}
            onVerifyEmail={handleVerifyEmail}
            onResendCode={handleResendCode}
            onForgotPassword={handleForgotPassword}
            onResetPassword={handleResetPassword}
            homeUrl={homeAddress(locale)}
            page={page}
            onPageChange={(next) =>
              navigate(AUTH_PATHS[next], {
                // Not in the address: the sign-up form runs a script of Cloudflare
                state: { from: destinationOf(location), resume: sharedResume },
              })
            }
            captcha={<SignupCaptcha ref={captcha} />}
          />
        </div>
      </div>
    );
  }

  // Signed in just now, or already when the form was opened
  if (authPage) return <Navigate to={destinationOf(location)} replace />;

  return (
    <AuthContext.Provider value={{ isAdmin, logout, deleteAccount }}>
      {children}
    </AuthContext.Provider>
  );
}
