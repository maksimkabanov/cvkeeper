import React from "react";
import { Link, useLocation } from "react-router-dom";
import { cn } from "@repo/ui/lib/utils";
import { LanguageSelector } from "@repo/ui/components/language-selector";
import {
  FileText,
  LayoutDashboard,
  User,
  LayoutTemplate,
  FileOutput,
  LogOut,
} from "lucide-react";
import { AuthGuard, useAuth } from "./auth-guard";
import { useTranslation } from "@repo/i18n";

type WorkplaceShellProps = {
  children: React.ReactNode;
};

const navIcons = {
  dashboard: LayoutDashboard,
  profiles: User,
  templates: LayoutTemplate,
  resumes: FileOutput,
} as const;

export function WorkplaceShell({ children }: WorkplaceShellProps) {
  return (
    <AuthGuard>
      <WorkplaceLayout>{children}</WorkplaceLayout>
    </AuthGuard>
  );
}

function LogoutButton({ className }: { className?: string }) {
  const { t } = useTranslation();
  const { logout } = useAuth();

  return (
    <button
      type="button"
      onClick={() => void logout()}
      className={cn(
        "flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground cursor-pointer",
        className,
      )}
    >
      <LogOut className="size-4" />
      {t("workplace.logout", "Sign out")}
    </button>
  );
}

function WorkplaceLayout({ children }: WorkplaceShellProps) {
  const { t } = useTranslation();
  const location = useLocation();

  const navItems = [
    {
      route: "/editor",
      label: t("workplace.nav.dashboard"),
      icon: navIcons.dashboard,
    },
    {
      route: "/profiles",
      label: t("workplace.nav.profiles"),
      icon: navIcons.profiles,
    },
    {
      route: "/templates",
      label: t("workplace.nav.templates"),
      icon: navIcons.templates,
    },
    {
      route: "/resumes",
      label: t("workplace.nav.resumes"),
      icon: navIcons.resumes,
    },
  ];

  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      {/* Боковая панель навигации */}
      <aside className="border-b border-border/60 bg-muted/20 md:sticky md:top-0 md:h-screen md:w-56 md:shrink-0 md:overflow-y-auto md:border-b-0 md:border-r">
        <div className="flex h-14 items-center gap-2 border-b border-border/40 px-4 md:h-16">
          {/* Ссылка на главную страницу основного сайта */}
          <a
            href="/"
            className="flex items-center gap-2 rounded-sm transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <FileText className="size-5 text-primary" />
            <span className="font-bold tracking-tight text-foreground">
              {t("meta.siteName", "CVKeeper")}
            </span>
          </a>
        </div>

        <nav className="flex gap-1 overflow-x-auto p-2 md:flex-col">
          {navItems.map((item) => {
            const isActive = location.pathname.startsWith(item.route);

            return (
              <Link
                key={item.route}
                to={item.route}
                className={cn(
                  "flex items-center gap-2 rounded-lg px-3 py-2 text-sm whitespace-nowrap transition-colors",
                  isActive
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                <item.icon className="size-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden space-y-2 p-4 md:block">
          <LanguageSelector label={t("nav.language")} />
          <LogoutButton className="w-full" />
        </div>
      </aside>

      {/* Основная область контента */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 items-center justify-end gap-2 border-b border-border/40 px-4 md:hidden">
          <LanguageSelector label={t("nav.language")} />
          <LogoutButton />
        </header>
        <main className="flex-1 p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}
