import React, { useEffect, useRef, useState } from "react";
import { useTranslation } from "@repo/i18n";
import { isPasswordTooLong, meetsPasswordRequirements } from "../lib/password";
import { getLocalizedHref } from "../lib/utils";
import { GoogleButton } from "./google-button";
import { PasswordHint } from "./password-hint";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "./ui/card";

export interface AuthSubmitData {
  email: string;
  password: string;
  name?: string;
  rememberMe: boolean;
}

export interface ResetPasswordData {
  email: string;
  code: string;
  password: string;
  rememberMe: boolean;
}

/**
 * How a code was sent: `checkSpam` when it went through a mail server that
 * inboxes trust less, so the card asks the user to look in the spam folder.
 */
export interface CodeSent {
  checkSpam: boolean;
}

/**
 * What the card should show after login or registration: a `CodeSent` when
 * the email still needs a code (the server has sent one).
 */
export type AuthSubmitResult = CodeSent | void;

export interface AuthCardProps {
  // All network logic comes from outside; callbacks throw an Error whose
  // message is the text to show.
  onSubmit: (
    data: AuthSubmitData,
    isLogin: boolean,
  ) => Promise<AuthSubmitResult>;
  onVerifyEmail: (
    email: string,
    code: string,
    rememberMe: boolean,
  ) => Promise<void>;
  onResendCode: (email: string) => Promise<CodeSent>;
  onForgotPassword: (email: string) => Promise<CodeSent>;
  onResetPassword: (data: ResetPasswordData) => Promise<void>;
  onBackToHome?: () => void;
  homeUrl?: string;
  /** The form to show. The host keeps it, as each has an address of its own. */
  page: AuthPage;
  onPageChange: (page: AuthPage) => void;
  /** Filled in at the start. */
  initialEmail?: string;
  /** Someone with an account signs in again over their page: no sign-up and no way home. */
  signInOnly?: boolean;
  /** The address that leads to Google; without it there is no button. */
  googleAddress?: (rememberMe: boolean) => string;
  /** Before the browser leaves for Google. */
  onGoogle?: () => void;
  /** Shown at the start: why the last attempt, made on another page, failed. */
  initialError?: string;
  /** Bot check of the sign-up form; mounted only while that form is shown. */
  captcha?: React.ReactNode;
}

/** The forms a visitor can open; the others need a code sent from one of them. */
export type AuthPage = "login" | "register" | "forgot";

type CodeStep = "verify" | "reset";
type Mode = AuthPage | CodeStep;

/** Seconds before another code can be requested; matches the server. */
const RESEND_COOLDOWN_S = 60;

/** As tall as the submit button */
const inputClass = "h-10";

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block space-y-2">
      <span className="text-sm font-medium">{label}</span>
      {children}
    </label>
  );
}

/** What the user accepts by signing up, with links to the site's pages. */
export function LegalNotice() {
  const { t, locale } = useTranslation();
  const links: Record<string, [path: string, label: string]> = {
    "{terms}": ["terms", t("authCard.termsLink")],
    "{privacy}": ["privacy", t("authCard.privacyLink")],
  };

  return (
    <p className="text-center text-xs text-muted-foreground">
      {t("authCard.legal")
        .split(/(\{terms\}|\{privacy\})/)
        .map((part) => {
          const link = links[part];
          if (!link) return part;
          return (
            // A new tab keeps what is already typed into the form
            <a
              key={part}
              href={getLocalizedHref(link[0], locale)}
              target="_blank"
              rel="noopener noreferrer"
              className="underline transition-colors hover:text-foreground"
            >
              {link[1]}
            </a>
          );
        })}
    </p>
  );
}

export function AuthCard({
  onSubmit,
  onVerifyEmail,
  onResendCode,
  onForgotPassword,
  onResetPassword,
  onBackToHome,
  homeUrl = "/",
  page,
  onPageChange,
  initialEmail = "",
  signInOnly = false,
  googleAddress,
  onGoogle,
  initialError,
  captcha,
}: AuthCardProps) {
  const { t } = useTranslation();
  const [shownPage, setShownPage] = useState(page);
  const [codeStep, setCodeStep] = useState<CodeStep | null>(null);
  const mode: Mode = codeStep ?? page;
  const setsPassword = mode === "register" || mode === "reset";

  const [name, setName] = useState("");
  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState("");
  const [passwordRepeat, setPasswordRepeat] = useState("");
  const [attempted, setAttempted] = useState(false);
  const passwordInput = useRef<HTMLInputElement>(null);
  const [code, setCode] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState<string | null>(initialError ?? null);
  const [notice, setNotice] = useState<string | null>(null);
  const [checkSpam, setCheckSpam] = useState(false);
  const [loading, setLoading] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  /** Forgets what belongs to the form being left; the email stays. */
  function clearForm() {
    setCheckSpam(false);
    setError(null);
    setNotice(null);
    setCode("");
    setPassword("");
    setPasswordRepeat("");
    setAttempted(false);
  }

  // Also when the page changes from outside, by "back" of the browser
  if (page !== shownPage) {
    setShownPage(page);
    setCodeStep(null);
    clearForm();
  }

  function openPage(next: AuthPage) {
    setCodeStep(null);
    clearForm();
    if (next !== page) onPageChange(next);
  }

  function askForCode(step: CodeStep, sent: CodeSent) {
    clearForm();
    setCheckSpam(sent.checkSpam);
    setCooldown(RESEND_COOLDOWN_S);
    setCodeStep(step);
  }

  /** Runs a request with the loading state; shows its error, if any. */
  async function run(action: () => Promise<void>) {
    setError(null);
    setNotice(null);
    setLoading(true);
    try {
      await action();
    } catch (err) {
      setError(
        err instanceof Error && err.message
          ? err.message
          : t("authCard.errorGeneric"),
      );
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    if (setsPassword && !meetsPasswordRequirements(password)) {
      setError(null);
      passwordInput.current?.focus();
      return;
    }
    if (setsPassword && isPasswordTooLong(password)) {
      setError(t("authCard.errorPasswordTooLong"));
      return;
    }
    switch (mode) {
      case "login":
      case "register":
        return run(async () => {
          const result = await onSubmit(
            { email, password, name, rememberMe },
            mode === "login",
          );
          if (result) askForCode("verify", result);
        });
      case "verify":
        return run(() => onVerifyEmail(email, code, rememberMe));
      case "forgot":
        return run(async () => {
          askForCode("reset", await onForgotPassword(email));
        });
      case "reset":
        if (password !== passwordRepeat) {
          setError(t("authCard.errorPasswordsDiffer"));
          return;
        }
        return run(() =>
          onResetPassword({ email, code, password, rememberMe }),
        );
    }
  }

  function resendCode() {
    return run(async () => {
      const sent = await (mode === "reset"
        ? onForgotPassword(email)
        : onResendCode(email));
      // Only ever raised: the earlier code may still be in the spam folder
      if (sent.checkSpam) setCheckSpam(true);
      setCooldown(RESEND_COOLDOWN_S);
      setNotice(t("authCard.codeResent"));
    });
  }

  const titles: Record<Mode, [string, string]> = {
    login: [t("authCard.loginTitle"), t("authCard.loginSubtitle")],
    register: [t("authCard.registerTitle"), t("authCard.registerSubtitle")],
    verify: [
      t("authCard.verifyTitle"),
      t("authCard.codeSentTo").replace("{email}", email),
    ],
    forgot: [t("authCard.forgotTitle"), t("authCard.forgotSubtitle")],
    reset: [
      t("authCard.resetTitle"),
      t("authCard.codeSentTo").replace("{email}", email),
    ],
  };
  const buttons: Record<Mode, string> = {
    login: t("authCard.signInButton"),
    register: t("authCard.signUpButton"),
    verify: t("authCard.verifyButton"),
    forgot: t("authCard.sendCodeButton"),
    reset: t("authCard.resetButton"),
  };
  const [title, subtitle] = titles[mode];
  const usesCode = mode === "verify" || mode === "reset";
  // The saved password is offered only for signing in, elsewhere a new one
  const passwordField = mode === "login" ? "current-password" : "new-password";

  return (
    <Card className="w-full max-w-md shadow-md">
      <CardHeader>
        <CardTitle role="heading" aria-level={1} className="text-2xl font-bold text-center">
          {title}
        </CardTitle>
        <CardDescription className="text-center">{subtitle}</CardDescription>
      </CardHeader>
      <CardContent>
        {googleAddress && (mode === "login" || mode === "register") && (
          <div className="mb-4 space-y-4">
            {/* A new tab keeps the page under the form, which has unsaved changes */}
            <GoogleButton href={googleAddress(rememberMe)} newTab={signInOnly} onLeave={onGoogle} />
            {/* The button makes an account for who has none; the sign-up form says it at its end */}
            {mode === "login" && !signInOnly && <LegalNotice />}
            <div className="flex items-center gap-3 text-xs text-muted-foreground">
              <span className="h-px flex-1 bg-border" />
              {t("authCard.google.or")}
              <span className="h-px flex-1 bg-border" />
            </div>
          </div>
        )}
        {/* The key gives every mode its own fields: password managers remember
            what a field was for, so one reused for another purpose confuses them */}
        <form key={mode} onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div
              role="alert"
              className="rounded-lg bg-destructive/10 p-3 text-center text-sm font-medium text-destructive"
            >
              {error}
            </div>
          )}
          {notice && (
            <div
              role="status"
              className="rounded-lg bg-primary/10 p-3 text-center text-sm font-medium text-primary"
            >
              {notice}
            </div>
          )}

          {usesCode && checkSpam && (
            <div
              role="note"
              className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-center text-sm font-medium text-amber-900 dark:border-amber-700 dark:bg-amber-950 dark:text-amber-100"
            >
              {t("authCard.checkSpam")}
            </div>
          )}

          {mode === "register" && (
            <Field label={t("authCard.nameLabel")}>
              <Input
                type="text"
                required
                maxLength={200}
                id="name"
                name="name"
                autoComplete="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className={inputClass}
                readOnly={loading}
              />
            </Field>
          )}

          {/* Also shown, read-only, with the new password: password managers
              need it to update the saved entry instead of adding another one */}
          {mode !== "verify" && (
            <Field label={t("authCard.emailLabel")}>
              <Input
                type="email"
                required
                id="username"
                name="username"
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={
                  mode === "reset"
                    ? `${inputClass} bg-muted text-muted-foreground`
                    : inputClass
                }
                readOnly={loading || mode === "reset"}
              />
            </Field>
          )}

          {usesCode && (
            <Field label={t("authCard.codeLabel")}>
              <Input
                type="text"
                required
                inputMode="numeric"
                id="one-time-code"
                name="one-time-code"
                autoComplete="one-time-code"
                pattern="\d{6}"
                maxLength={6}
                placeholder="000000"
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                className={`${inputClass} text-center font-mono text-lg tracking-[0.5em] md:text-lg`}
                readOnly={loading}
                autoFocus
              />
            </Field>
          )}

          {(mode === "login" || mode === "register" || mode === "reset") && (
            <Field
              label={
                mode === "reset"
                  ? t("authCard.newPasswordLabel")
                  : t("authCard.passwordLabel")
              }
            >
              <Input
                ref={passwordInput}
                type="password"
                required
                // Shorter ones the server refuses as a wrong request, not as a wrong password
                minLength={mode === "login" ? 6 : undefined}
                id={passwordField}
                name={passwordField}
                autoComplete={passwordField}
                aria-describedby={
                  mode === "login" ? undefined : "password-hint"
                }
                aria-invalid={
                  (setsPassword && attempted && !meetsPasswordRequirements(password)) || undefined
                }
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={inputClass}
                readOnly={loading}
              />
            </Field>
          )}
          {setsPassword && (
            <div id="password-hint">
              <PasswordHint password={password} attempted={attempted} />
            </div>
          )}

          {mode === "reset" && (
            <Field label={t("authCard.repeatPasswordLabel")}>
              <Input
                type="password"
                required
                id="new-password-repeat"
                name="new-password-repeat"
                autoComplete="new-password"
                value={passwordRepeat}
                onChange={(e) => setPasswordRepeat(e.target.value)}
                className={inputClass}
                readOnly={loading}
              />
            </Field>
          )}

          {mode === "login" && (
            <div className="text-right text-sm">
              <button
                type="button"
                onClick={() => openPage("forgot")}
                className="font-medium text-primary underline cursor-pointer"
              >
                {t("authCard.forgotPassword")}
              </button>
            </div>
          )}

          {mode !== "forgot" && (
            <label className="flex cursor-pointer items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="size-4 cursor-pointer accent-primary"
                disabled={loading}
              />
              {t("authCard.rememberMe")}
            </label>
          )}

          {mode === "register" && captcha}

          <Button
            type="submit"
            className="w-full h-10 mt-2 cursor-pointer"
            disabled={loading}
            // Not on submit: the browser holds that back while another field is empty
            onClick={() => setAttempted(true)}
          >
            {loading ? t("authCard.loading") : buttons[mode]}
          </Button>

          {mode === "register" && <LegalNotice />}

          {usesCode && (
            <div className="text-center text-sm text-muted-foreground">
              {cooldown > 0 ? (
                t("authCard.resendIn").replace("{seconds}", String(cooldown))
              ) : (
                <button
                  type="button"
                  onClick={resendCode}
                  className="font-medium text-primary underline cursor-pointer"
                  disabled={loading}
                >
                  {t("authCard.resendCode")}
                </button>
              )}
            </div>
          )}
        </form>

        {(mode === "login" || mode === "register") && !signInOnly && (
          <div className="mt-6 text-center text-sm text-muted-foreground">
            {mode === "login"
              ? t("authCard.dontHaveAccount")
              : t("authCard.alreadyHaveAccount")}{" "}
            <button
              type="button"
              onClick={() => openPage(mode === "login" ? "register" : "login")}
              className="font-medium text-primary underline cursor-pointer"
            >
              {mode === "login"
                ? t("authCard.toRegister")
                : t("authCard.toLogin")}
            </button>
          </div>
        )}
        {mode !== "login" && mode !== "register" && (
          <div className="mt-6 text-center text-sm text-muted-foreground">
            <button
              type="button"
              onClick={() => openPage("login")}
              className="font-medium text-primary underline cursor-pointer"
            >
              {t("authCard.backToSignIn")}
            </button>
          </div>
        )}

        {!signInOnly && (
          <div className="mt-2 text-center text-sm text-muted-foreground">
            {onBackToHome ? (
              <button
                type="button"
                onClick={onBackToHome}
                className="inline-flex items-center gap-1 text-xs transition-colors hover:text-foreground cursor-pointer bg-transparent border-0"
              >
                ← {t("authCard.backToHome")}
              </button>
            ) : (
              <a
                href={homeUrl}
                className="inline-flex items-center gap-1 text-xs transition-colors hover:text-foreground"
              >
                ← {t("authCard.backToHome")}
              </a>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
