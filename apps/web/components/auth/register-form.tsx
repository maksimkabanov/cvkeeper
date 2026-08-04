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
import { ApiUser, DefaultService } from "@/lib/api/generated";
import { getRootPath } from "@/lib/utils";
import { LanguageSelector } from "../language-selector";

interface RegisterFormProps {
  onRegisterSuccess: (user: ApiUser) => void;
  handleBackToLoginClick: () => void;
}

export function RegisterForm({
  onRegisterSuccess,
  handleBackToLoginClick,
}: RegisterFormProps) {
  const t = useTranslations("auth");
  const tNav = useTranslations("nav");
  const locale = useLocale();

  const [name, setName] = useState("");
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
      const response = await DefaultService.postApiAuthRegister({
        name,
        email,
        password,
      });

      onRegisterSuccess(response.user);
    } catch (err: unknown) {
      const apiError = err as { status?: number; body?: { error?: string } };
      if (apiError.status === 409) {
        setError(t("errorEmailExists"));
      } else {
        setError(apiError.body?.error || t("errorGeneric"));
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col items-center justify-center bg-muted/30 px-4 py-12 sm:px-6 lg:px-8">
      <Card className="w-full max-w-md sm:min-w-[448px] shadow-md">
        <CardHeader className="space-y-1">
          <CardTitle className="text-2xl font-bold tracking-tight text-center">
            {t("registerTitle")}
          </CardTitle>
          <CardDescription className="text-center">
            {t("registerSubtitle")}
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
                htmlFor="name"
                className="text-sm font-medium text-foreground"
              >
                {t("nameLabel")}
              </label>
              <input
                id="name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                placeholder="John Doe"
                disabled={loading}
              />
            </div>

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
                disabled={loading}
              />
            </div>

            <Button
              type="submit"
              className="w-full h-10 mt-2 font-medium"
              disabled={loading}
            >
              {loading ? t("loading") : t("signUpButton")}
            </Button>
          </form>

          <div className="mt-6 text-center text-sm text-muted-foreground">
            {t("alreadyHaveAccount")}{" "}
            <button
              type="button"
              onClick={handleBackToLoginClick}
              className="font-medium text-primary underline-offset-4 hover:underline bg-transparent border-none p-0 cursor-pointer"
            >
              {t("toLogin")}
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
