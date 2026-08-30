import React, { useEffect, useState } from "react";
import { AuthService } from "@repo/api-client";
import { AuthCard } from "@repo/ui/components/auth-card";

export function AuthGuard({ children }: { children: React.ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);

  useEffect(() => {
    AuthService.authControllerMe()
      .then(() => setIsAuthenticated(true))
      .catch(() => setIsAuthenticated(false));
  }, []);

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
        <AuthCard onSuccess={() => setIsAuthenticated(true)} homeUrl="/" />
      </div>
    );
  }

  return <>{children}</>;
}
