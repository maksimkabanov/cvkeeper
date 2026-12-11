import React, { useState } from "react";
import { useTranslation } from "@repo/i18n";
import { Button } from "./ui/button";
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

export interface AuthCardProps {
  // Вся сетевая логика передается снаружи
  onSubmit: (data: AuthSubmitData, isLogin: boolean) => Promise<void>;
  onBackToHome?: () => void;
  homeUrl?: string;
  defaultMode?: "login" | "register";
}

export function AuthCard({
  onSubmit,
  onBackToHome,
  homeUrl = "/",
  defaultMode = "login",
}: AuthCardProps) {
  const { t } = useTranslation();
  const [mode, setMode] = useState<"login" | "register">(defaultMode);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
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
      await onSubmit({ email, password, name, rememberMe }, isLogin);
    } catch (err: any) {
      // Приложение выбрасывает ошибку с ключом перевода или текстом
      setError(err.message || t("authCard.errorGeneric"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card className="w-full max-w-md shadow-md">
      <CardHeader>
        <CardTitle className="text-2xl font-bold text-center">
          {isLogin ? t("authCard.loginTitle") : t("authCard.registerTitle")}
        </CardTitle>
        <CardDescription className="text-center">
          {isLogin
            ? t("authCard.loginSubtitle")
            : t("authCard.registerSubtitle")}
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
                {t("authCard.nameLabel")}
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                disabled={loading}
              />
            </div>
          )}

          <div className="space-y-2">
            <label className="text-sm font-medium">
              {t("authCard.emailLabel")}
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              disabled={loading}
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">
              {t("authCard.passwordLabel")}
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

          <Button
            type="submit"
            className="w-full h-10 mt-2 cursor-pointer"
            disabled={loading}
          >
            {loading
              ? t("authCard.loading")
              : isLogin
                ? t("authCard.signInButton")
                : t("authCard.signUpButton")}
          </Button>
        </form>

        <div className="mt-6 text-center text-sm text-muted-foreground">
          {isLogin
            ? t("authCard.dontHaveAccount")
            : t("authCard.alreadyHaveAccount")}{" "}
          <button
            type="button"
            onClick={toggleMode}
            className="font-medium text-primary underline cursor-pointer"
          >
            {isLogin ? t("authCard.toRegister") : t("authCard.toLogin")}
          </button>
        </div>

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
      </CardContent>
    </Card>
  );
}
