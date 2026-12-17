import React from "react";
import { Link, useLocation } from "react-router-dom";
import { cn } from "@repo/ui/lib/utils";
import {
  FileText,
  User,
  LayoutTemplate,
  LogOut,
  Settings,
} from "lucide-react";
import { AuthGuard, useAuth } from "./auth-guard";
import { useTranslation } from "@repo/i18n";
import { mayLeave } from "../features/unsaved/ask-to-leave";

/** The last merged pull request in this build (set by CI), or "dev" for a build made elsewhere. */
const APP_VERSION = import.meta.env.VITE_APP_VERSION
  ? `v${import.meta.env.VITE_APP_VERSION}`
  : "dev";

type WorkplaceShellProps = {
  children: React.ReactNode;
};

const navIcons = {
  profiles: User,
  templates: LayoutTemplate,
} as const;

export function WorkplaceShell({ children }: WorkplaceShellProps) {
  return (
    <AuthGuard>
      <WorkplaceLayout>{children}</WorkplaceLayout>
    </AuthGuard>
  );
}

function LogoutButton({
  className,
  iconOnly = false,
}: {
  className?: string;
  /** Only the icon, for the narrow top bar of phones. */
  iconOnly?: boolean;
}) {
  const { t } = useTranslation();
  const { logout } = useAuth();
  const label = t("workplace.logout", "Sign out");
  const signOut = async () => {
    if (await mayLeave(t)) await logout();
  };

  return (
    <button
      type="button"
      onClick={() => void signOut()}
      aria-label={iconOnly ? label : undefined}
      title={iconOnly ? label : undefined}
      className={cn(
        "flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground cursor-pointer",
        className,
      )}
    >
      <LogOut className="size-4" />
      {!iconOnly && label}
    </button>
  );
}

function AccountLink({
  className,
  iconOnly = false,
}: {
  className?: string;
  /** Only the icon, for the narrow top bar of phones. */
  iconOnly?: boolean;
}) {
  const { t } = useTranslation();
  const isActive = useLocation().pathname.startsWith("/account");
  const label = t("workplace.nav.account", "Account");

  return (
    <Link
      to="/account"
      aria-current={isActive ? "page" : undefined}
      aria-label={iconOnly ? label : undefined}
      title={iconOnly ? label : undefined}
      className={cn(
        "flex items-center gap-2 rounded-lg px-3 py-2 text-sm transition-colors",
        isActive
          ? "bg-primary text-primary-foreground"
          : "text-muted-foreground hover:bg-muted hover:text-foreground",
        className,
      )}
    >
      <Settings className="size-4" />
      {!iconOnly && label}
    </Link>
  );
}

function WorkplaceLayout({ children }: WorkplaceShellProps) {
  const { t } = useTranslation();
  const location = useLocation();

  const navItems = [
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
  ];

  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <aside className="border-b border-border/60 bg-muted/20 md:sticky md:top-0 md:flex md:h-screen md:w-56 md:shrink-0 md:flex-col md:overflow-y-auto md:border-b-0 md:border-r">
        <div className="flex h-14 shrink-0 items-center gap-2 border-b border-border/40 px-4 md:h-16">
          <a
            href="/"
            className="flex items-center gap-2 rounded-sm transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <FileText className="size-5 text-primary" />
            <span className="font-bold tracking-tight text-foreground">
              {t("meta.siteName", "CVKeeper")}
            </span>
          </a>
          {/* Phones: the account and sign-out share the logo's row */}
          <div className="ml-auto flex items-center gap-1 md:hidden">
            <AccountLink iconOnly className="px-2" />
            <LogoutButton iconOnly className="px-2" />
          </div>
        </div>

        {/* Phones: the two sections side by side; wider screens: a column */}
        <nav className="grid grid-cols-2 gap-1 p-2 md:flex md:flex-col">
          {navItems.map((item) => {
            const isActive = location.pathname.startsWith(item.route);

            return (
              <Link
                key={item.route}
                to={item.route}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "flex min-w-0 flex-col items-center gap-1 rounded-lg px-1 py-1.5 text-xs transition-colors md:flex-row md:gap-2 md:px-3 md:py-2 md:text-sm",
                  isActive
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                <item.icon className="size-4 shrink-0" />
                <span className="max-w-full truncate">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="hidden space-y-2 p-4 md:block">
          <AccountLink className="w-full" />
          <LogoutButton className="w-full" />
        </div>

        <p className="mt-auto hidden px-7 pb-4 text-xs text-muted-foreground md:block">
          {APP_VERSION}
        </p>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <main className="flex-1 p-4 sm:p-6">{children}</main>
        {/* Phones only: on wider screens some pages fill the window exactly, so it is in the sidebar */}
        <footer className="px-4 pb-4 text-center text-xs text-muted-foreground md:hidden">
          {APP_VERSION}
        </footer>
      </div>
    </div>
  );
}
