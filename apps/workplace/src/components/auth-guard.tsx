import React, { useEffect, useState } from "react";
import { AuthService } from "@repo/api-client";
import { AuthCard, type AuthSubmitData } from "@repo/ui/components/auth-card";
import { useTranslation } from "@repo/i18n";

export function AuthGuard({ children }: { children: React.ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);
  const { t } = useTranslation();

  // 1. Проверяем текущую сессию при загрузке
  useEffect(() => {
    AuthService.authControllerMe()
      .then(() => setIsAuthenticated(true))
      .catch(() => setIsAuthenticated(false));
  }, []);

  // 2. Обрабатываем сабмит из "глупого" AuthCard
  const handleAuthSubmit = async (data: AuthSubmitData, isLogin: boolean) => {
    try {
      if (isLogin) {
        await AuthService.authControllerLogin({
          email: data.email,
          password: data.password,
          rememberMe: data.rememberMe,
        });
      } else {
        await AuthService.authControllerRegister({
          name: data.name || "",
          email: data.email,
          password: data.password,
          rememberMe: data.rememberMe,
        });
      }
      // Если всё успешно — пускаем пользователя
      setIsAuthenticated(true);
    } catch (err: any) {
      // 3. Обработка ошибок. Вытаскиваем статус из клиента (Axios / Fetch)
      const status = err?.status || err?.response?.status;

      if (isLogin) {
        // Пробрасываем ошибку дальше в AuthCard с нужным переводом
        throw new Error(
          status === 401
            ? t("authCard.errorInvalid", "Неверный email или пароль")
            : t("authCard.errorGeneric", "Произошла ошибка. Попробуйте позже."),
        );
      } else {
        throw new Error(
          status === 409
            ? t("authCard.errorEmailExists", "Email уже занят")
            : t("authCard.errorGeneric", "Произошла ошибка. Попробуйте позже."),
        );
      }
    }
  };

  // Пока проверяем авторизацию — крутим спиннер
  if (isAuthenticated === null) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="size-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  // Если не авторизован — показываем карточку входа
  if (!isAuthenticated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-muted/30 p-4">
        <AuthCard onSubmit={handleAuthSubmit} homeUrl="/" />
      </div>
    );
  }

  // Если всё ок — рендерим защищенный контент (рабочее место)
  return <>{children}</>;
}
