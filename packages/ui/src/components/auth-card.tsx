import React, { useState } from "react";
import { AuthService } from "@repo/api-client";
import { useTranslation } from "@repo/i18n";
import { Button } from "./ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "./ui/card";

export interface AuthCardProps {
  onSuccess: () => void;
  onBackToHome?: () => void;
  homeUrl?: string;
  defaultMode?: "login" | "register";
}

export function AuthCard({
  onSuccess,
  onBackToHome,
  homeUrl = "/",
  defaultMode = "login",
}: AuthCardProps) {
  const { t } = useTranslation();
  const [mode, setMode] = useState<"login" | "register">(defaultMode);

  // Form State
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const isLogin = mode === "login";

  const toggleMode = () => {
    setError(null);
    setMode((prev) => (prev === "login" ? "register" : "login"));
  };

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      if (isLogin) {
        await AuthService.authControllerLogin({ email, password });
      } else {
        await AuthService.authControllerRegister({ name, email, password });
      }
      onSuccess();
    } catch (err: any) {
      if (isLogin) {
        setError(
          err?.status === 401
            ? t("auth.errorInvalid", "Неверный логин или пароль")
            : t("auth.errorGeneric", "Ошибка входа"),
        );
      } else {
        setError(
          err?.status === 409
            ? t("auth.errorEmailExists", "Email уже зарегистрирован")
            : t("auth.errorGeneric", "Ошибка регистрации"),
        );
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card className="w-full max-w-md shadow-md">
      <CardHeader>
        <CardTitle className="text-2xl font-bold text-center">
          {isLogin
            ? t("auth.loginTitle", "Вход в систему")
            : t("auth.registerTitle", "Регистрация")}
        </CardTitle>
        <CardDescription className="text-center">
          {isLogin
            ? t("auth.loginSubtitle", "Введите данные для входа в свой аккаунт")
            : t("auth.registerSubtitle", "Создайте учетную запись")}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="rounded-lg bg-destructive/10 p-3 text-center text-sm font-medium text-destructive">
              {error}
            </div>
          )}

          {!isLogin && (
            <div className="space-y-2">
              <label className="text-sm font-medium">
                {t("auth.nameLabel", "Имя")}
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                placeholder="Иван"
                disabled={loading}
              />
            </div>
          )}

          <div className="space-y-2">
            <label className="text-sm font-medium">
              {t("auth.emailLabel", "Email")}
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              placeholder="name@example.com"
              disabled={loading}
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">
              {t("auth.passwordLabel", "Пароль")}
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              disabled={loading}
            />
          </div>

          <Button
            type="submit"
            className="w-full h-10 mt-2 cursor-pointer"
            disabled={loading}
          >
            {loading
              ? t("auth.loading", "Загрузка...")
              : isLogin
                ? t("auth.signInButton", "Войти")
                : t("auth.signUpButton", "Зарегистрироваться")}
          </Button>
        </form>

        <div className="mt-6 text-center text-sm text-muted-foreground">
          {isLogin
            ? t("auth.dontHaveAccount", "Нет аккаунта?")
            : t("auth.alreadyHaveAccount", "Уже есть аккаунт?")}{" "}
          <button
            type="button"
            onClick={toggleMode}
            className="font-medium text-primary underline cursor-pointer"
          >
            {isLogin
              ? t("auth.toRegister", "Зарегистрироваться")
              : t("auth.toLogin", "Войти")}
          </button>
        </div>

        <div className="mt-2 text-center text-sm text-muted-foreground">
          {onBackToHome ? (
            <button
              type="button"
              onClick={onBackToHome}
              className="inline-flex items-center gap-1 text-xs transition-colors hover:text-foreground cursor-pointer bg-transparent border-0"
            >
              ← {t("auth.backToHome", "На главную")}
            </button>
          ) : (
            <a
              href={homeUrl}
              className="inline-flex items-center gap-1 text-xs transition-colors hover:text-foreground"
            >
              ← {t("auth.backToHome", "На главную")}
            </a>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
