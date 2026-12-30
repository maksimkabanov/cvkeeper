import React, { useEffect, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { useTranslation } from "@repo/i18n";
import { isPasswordTooLong, meetsPasswordRequirements } from "../lib/password";
import { useCooldown } from "../lib/use-cooldown";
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
  /** What the forms have in common: the next one starts with it. */
  const [kept, setKept] = useState<Kept>({ name: "", email: initialEmail, rememberMe: false });
  const { email, rememberMe } = kept;
  const [startError, setStartError] = useState(initialError);
  const [checkSpam, setCheckSpam] = useState(false);
  const [cooldown, startCooldown] = useCooldown();

  function leaveForm() {
    setCodeStep(null);
    setCheckSpam(false);
    setStartError(undefined);
  }

  // Also when the page changes from outside, by "back" of the browser
  if (page !== shownPage) {
    setShownPage(page);
    leaveForm();
  }

  function openPage(next: AuthPage) {
    leaveForm();
    if (next !== page) onPageChange(next);
  }

  function askForCode(step: CodeStep, sent: CodeSent) {
    setStartError(undefined);
    setCheckSpam(sent.checkSpam);
    startCooldown(RESEND_COOLDOWN_S);
    setCodeStep(step);
  }

  async function submit(fields: Fields) {
    const password = fields[mode === "login" ? "current-password" : "new-password"];
    const code = fields["one-time-code"];
    switch (mode) {
      case "login":
      case "register": {
        const result = await onSubmit({ ...kept, password }, mode === "login");
        if (result) askForCode("verify", result);
        return;
      }
      case "verify":
        return onVerifyEmail(email, code, rememberMe);
      case "forgot":
        return askForCode("reset", await onForgotPassword(email));
      case "reset":
        return onResetPassword({ email, code, password, rememberMe });
    }
  }

  async function resendCode() {
    const sent = await (mode === "reset" ? onForgotPassword(email) : onResendCode(email));
    // Only ever raised: the earlier code may still be in the spam folder
    if (sent.checkSpam) setCheckSpam(true);
    startCooldown(RESEND_COOLDOWN_S);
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
  const [title, subtitle] = titles[mode];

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
        <ModeForm
          key={mode}
          mode={mode}
          kept={kept}
          onKept={(changed) => setKept((current) => ({ ...current, ...changed }))}
          startError={startError}
          checkSpam={checkSpam}
          cooldown={cooldown}
          onSubmit={submit}
          onResend={resendCode}
          onForgot={() => openPage("forgot")}
          captcha={captcha}
        />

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

type ChangeEvent = React.ChangeEvent<HTMLInputElement>;
type Kept = Pick<AuthSubmitData, "email" | "rememberMe"> & { name: string };

/** Named as in the page: password managers and `register` go by the same names. */
type Fields = Record<
  "name" | "username" | "one-time-code" | "current-password" | "new-password" | "new-password-repeat",
  string
>;

function ModeForm({
  mode,
  kept,
  onKept,
  startError,
  checkSpam,
  cooldown,
  onSubmit,
  onResend,
  onForgot,
  captcha,
}: {
  mode: Mode;
  kept: Kept;
  onKept: (changed: Partial<Kept>) => void;
  startError: string | undefined;
  checkSpam: boolean;
  cooldown: number;
  /** Rejects with an Error whose message is the text to show, as `onResend`. */
  onSubmit: (fields: Fields) => Promise<void>;
  onResend: () => Promise<void>;
  onForgot: () => void;
  captcha?: React.ReactNode;
}) {
  const { t } = useTranslation();
  const { register, handleSubmit, setError, clearErrors, setValue, trigger, control, formState } = useForm<Fields>({
    defaultValues: {
      name: kept.name,
      username: kept.email,
      "one-time-code": "",
      "current-password": "",
      "new-password": "",
      "new-password-repeat": "",
    },
  });
  const { errors, isSubmitting, isSubmitted } = formState;
  const [notice, setNotice] = useState<string>();
  const [resending, setResending] = useState(false);
  const loading = isSubmitting || resending;

  const usesCode = mode === "verify" || mode === "reset";
  const setsPassword = mode === "register" || mode === "reset";
  // The saved password is offered only for signing in, elsewhere a new one
  const passwordField = mode === "login" ? "current-password" : "new-password";
  const password = useWatch({ control, name: "new-password" });
  const attempted = setsPassword && (isSubmitted || errors["new-password"] !== undefined);
  const newPasswordRules = {
    // The hint under the field tells what is missing
    needs: meetsPasswordRequirements,
    length: (typed: string) => !isPasswordTooLong(typed) || t("authCard.errorPasswordTooLong"),
  };

  const fail = (error: unknown) =>
    setError("root", {
      message: error instanceof Error && error.message ? error.message : t("authCard.errorGeneric"),
    });
  useEffect(() => {
    if (startError) setError("root", { message: startError });
  }, [startError, setError]);
  const error = errors.root?.message || errors["new-password"]?.message || errors["new-password-repeat"]?.message;

  const send = async (fields: Fields) => {
    setNotice(undefined);
    await onSubmit(fields).catch(fail);
  };
  const resend = async () => {
    clearErrors("root");
    setNotice(undefined);
    setResending(true);
    try {
      await onResend();
      setNotice(t("authCard.codeResent"));
    } catch (refusal) {
      fail(refusal);
    } finally {
      setResending(false);
    }
  };

  const buttons: Record<Mode, string> = {
    login: t("authCard.signInButton"),
    register: t("authCard.signUpButton"),
    verify: t("authCard.verifyButton"),
    forgot: t("authCard.sendCodeButton"),
    reset: t("authCard.resetButton"),
  };

  return (
    <form onSubmit={(event) => void handleSubmit(send)(event)} className="space-y-4">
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
            autoComplete="name"
            {...register("name", { onChange: (e: ChangeEvent) => onKept({ name: e.target.value }) })}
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
            autoComplete="username"
            {...register("username", { onChange: (e: ChangeEvent) => onKept({ email: e.target.value }) })}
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
            autoComplete="one-time-code"
            pattern="\d{6}"
            maxLength={6}
            placeholder="000000"
            {...register("one-time-code", {
              onChange: (e: ChangeEvent) => setValue("one-time-code", e.target.value.replace(/\D/g, "")),
            })}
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
            type="password"
            required
            // Shorter ones the server refuses as a wrong request, not as a wrong password
            minLength={mode === "login" ? 6 : undefined}
            id={passwordField}
            autoComplete={passwordField}
            aria-describedby={
              mode === "login" ? undefined : "password-hint"
            }
            aria-invalid={
              (attempted && !meetsPasswordRequirements(password)) || undefined
            }
            {...register(passwordField, { validate: setsPassword ? newPasswordRules : undefined, deps: "new-password-repeat" })}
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
            autoComplete="new-password"
            {...register("new-password-repeat", {
              validate: (repeat, fields) => repeat === fields["new-password"] || t("authCard.errorPasswordsDiffer"),
            })}
            className={inputClass}
            readOnly={loading}
          />
        </Field>
      )}

      {mode === "login" && (
        <div className="text-right text-sm">
          <button
            type="button"
            onClick={onForgot}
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
            checked={kept.rememberMe}
            onChange={(e) => onKept({ rememberMe: e.target.checked })}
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
        onClick={() => setsPassword && void trigger("new-password")}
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
              onClick={() => void resend()}
              className="font-medium text-primary underline cursor-pointer"
              disabled={loading}
            >
              {t("authCard.resendCode")}
            </button>
          )}
        </div>
      )}
    </form>
  );
}
