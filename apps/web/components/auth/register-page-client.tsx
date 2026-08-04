"use client";

import { useRouter } from "next/navigation";
import { useLocale } from "next-intl";
import { RegisterForm } from "@/components/auth/register-form";
import { getWorkspacePath } from "@/lib/utils";
import type { ApiUser } from "@/lib/api/generated";

export function RegisterPageClient() {
  const router = useRouter();
  const locale = useLocale();

  function handleSuccess(_user: ApiUser) {
    router.push(getWorkspacePath(locale, ""));
  }

  function handleBackToLogin() {
    router.push(getWorkspacePath(locale, ""));
  }

  return (
    <RegisterForm
      onRegisterSuccess={handleSuccess}
      handleBackToLoginClick={handleBackToLogin}
    />
  );
}
