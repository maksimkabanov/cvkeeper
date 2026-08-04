"use client";

import { useState } from "react";
import Link from "next/link";
import { useTranslations, useLocale } from "next-intl";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import "@/lib/api/configure-client";
import { DefaultService, ApiUser } from "@/lib/api/generated";
import { getRootPath } from "@/lib/utils";
import { RegisterForm } from "./register-form";
import { LanguageSelector } from "../language-selector";

interface LoginFormProps {
  onLoginSuccess: (user: ApiUser) => void;
}

export function LoginForm({ onLoginSuccess }: LoginFormProps) {
  const t = useTranslations("auth");
  const tNav = useTranslations("nav");
  const locale = useLocale();

  const [showRegister, setShowRegister] = useState(false);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const homePath = getRootPath(locale);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const { user } = await DefaultService.postApiAuthLogin({
        email,
        password,
      });

      onLoginSuccess(user);
    } catch (err: any) {
      setError(err.status === 401 ? t("errorInvalid") : t("errorGeneric"));
    } finally {
      setLoading(false);
    }
  }

  const handleRegisterClick = () => {
    setShowRegister(true);
  };
  const handleBackToLoginClick = () => {
    setShowRegister(false);
  };

  if (showRegister) {
    return (
      <RegisterForm
        onRegisterSuccess={onLoginSuccess}
        handleBackToLoginClick={handleBackToLoginClick}
      />
    );
  }

  return (
    <div className="flex flex-col items-center justify-center bg-muted/30 px-4 py-12 sm:px-6 lg:px-8">
      <Card className="w-full max-w-md sm:min-w-[448px] shadow-md">
        <CardHeader className="space-y-1">
          <CardTitle className="text-2xl font-bold tracking-tight text-center">
            {t("loginTitle")}
          </CardTitle>
          <CardDescription className="text-center">
            {t("loginSubtitle")}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="rounded-lg bg-destructive/10 p-3 text-sm font-medium text-destructive text-center">
                {error}
              </div>
            )}

            <div className="space-y-2">
              <label
                htmlFor="email"
                className="text-sm font-medium text-foreground"
              >
                {t("emailLabel")}
              </label>
              <input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                placeholder="name@example.com"
                disabled={loading}
              />
            </div>

            <div className="space-y-2">
              <label
                htmlFor="password"
                className="text-sm font-medium text-foreground"
              >
                {t("passwordLabel")}
              </label>
              <input
                id="password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                placeholder="••••••••"
                disabled={loading}
              />
            </div>

            <Button
              type="submit"
              className="w-full h-10 mt-2 font-medium cursor-pointer"
              disabled={loading}
            >
              {loading ? t("loading") : t("signInButton")}
            </Button>
          </form>

          <div className="mt-6 text-center text-sm text-muted-foreground">
            {t("dontHaveAccount")}{" "}
            <button
              type="button"
              onClick={handleRegisterClick}
              className="font-medium text-primary underline-offset-4 hover:underline bg-transparent border-none p-0 cursor-pointer"
            >
              {t("toRegister")}
            </button>
          </div>
        </CardContent>
      </Card>

      <div className="hidden p-4 md:flex flex-row items-center justify-between w-full border-t border-border/40 mt-auto">
        <div className="flex items-center">
          <LanguageSelector label={tNav("language")} />
        </div>

        <div className="text-sm text-muted-foreground flex items-center">
          <Link href={homePath} className="underline-offset-4 hover:underline">
            ← {t("backToHome")}
          </Link>
        </div>
      </div>
    </div>
  );
}
