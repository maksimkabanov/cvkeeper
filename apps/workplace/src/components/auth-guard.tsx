import React, {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { AuthService } from "@repo/api-client";
import {
  AuthCard,
  type AuthSubmitData,
  type AuthSubmitResult,
  type ResetPasswordData,
} from "@repo/ui/components/auth-card";
import { useTranslation } from "@repo/i18n";
import {
  SignupCaptcha,
  type SignupCaptchaHandle,
} from "../features/captcha/signup-captcha";
import { CaptchaError } from "../features/captcha/token-source";
import {
  availableAtText,
  limitRefusalOf,
} from "../features/account/limit-refusal";
import { format } from "../features/profile-data/i18n";

type AuthContextValue = {
  /** Shows the admin menu; every admin route checks the access itself. */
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

export function AuthGuard({ children }: { children: React.ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  // The site's "Create a resume" links to `/workplace?signup`
  const [startMode, setStartMode] = useState<"login" | "register">(() =>
    new URLSearchParams(window.location.search).has("signup")
      ? "register"
      : "login",
  );
  const captcha = useRef<SignupCaptchaHandle>(null);
  const { t, locale } = useTranslation();

  // Check the current session on load
  useEffect(() => {
    AuthService.authControllerMe()
      .then((account) => {
        setIsAdmin(account.admin === true);
        setIsAuthenticated(true);
      })
      .catch(() => setIsAuthenticated(false));
  }, []);

  /** Opens the workplace after a sign-in. Without an answer, only the admin menu is missing. */
  const enter = async () => {
    const account = await AuthService.authControllerMe().catch(() => undefined);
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

  const logout = async () => {
    try {
      await AuthService.authControllerLogout();
    } finally {
      setStartMode("login");
      // Even if the request failed, leave the workplace: the cookies may be gone
      setIsAuthenticated(false);
    }
  };

  const deleteAccount = async (password: string) => {
    await AuthService.authControllerDeleteAccount({ password });
    setStartMode("login");
    setIsAuthenticated(false);
  };

  // Spinner while the session is being checked
  if (isAuthenticated === null) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="size-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-muted/30 p-4">
        <AuthCard
          onSubmit={handleAuthSubmit}
          onVerifyEmail={handleVerifyEmail}
          onResendCode={handleResendCode}
          onForgotPassword={handleForgotPassword}
          onResetPassword={handleResetPassword}
          homeUrl="/"
          defaultMode={startMode}
          captcha={<SignupCaptcha ref={captcha} />}
        />
      </div>
    );
  }

  return (
    <AuthContext.Provider value={{ isAdmin, logout, deleteAccount }}>
      {children}
    </AuthContext.Provider>
  );
}
