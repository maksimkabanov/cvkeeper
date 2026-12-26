import React, { type ComponentType, lazy, Suspense, useRef } from "react";
import { cn } from "@repo/ui/lib/utils";
import {
  FileText,
  Handshake,
  User,
  Users,
  LayoutTemplate,
  LogOut,
  Settings,
} from "lucide-react";
import { AuthGuard, useAuth } from "./auth-guard";
import { NavLink } from "./nav-link";
import { SideLink } from "./side-link";
import { useSignOut } from "./use-sign-out";
import { useMatch } from "react-router-dom";
import { useTranslation } from "@repo/i18n";
import { APP_VERSION } from "../app-version";
import { CompanyProvider } from "../features/company/company-provider";
import { NotificationBell } from "../features/company/notification-bell";
import { useCompany } from "../features/company/use-company";
import { FeedbackButton } from "../features/feedback/feedback-button";
import { homeAddress } from "../language";

/**
 * Downloaded and rendered only for an admin, so it never flashes for the others.
 * If it does not load, the page works without it.
 */
const AdminLink = lazy<ComponentType<{ className?: string; iconOnly?: boolean }>>(() =>
  import("../features/admin/admin-link").catch(() => ({ default: () => null })),
);

type WorkplaceShellProps = {
  children: React.ReactNode;
};

const navIcons = {
  profiles: User,
  templates: LayoutTemplate,
  employees: Users,
  offers: Handshake,
} as const;

export function WorkplaceShell({ children }: WorkplaceShellProps) {
  return (
    <AuthGuard>
      <CompanyProvider>
        <WorkplaceLayout>{children}</WorkplaceLayout>
      </CompanyProvider>
    </AuthGuard>
  );
}

function LogoutButton({ className }: { className?: string }) {
  const { t } = useTranslation();
  const signOut = useSignOut();

  return (
    <button
      type="button"
      onClick={() => void signOut()}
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

function AccountLink({ className, iconOnly }: { className?: string; iconOnly?: boolean }) {
  const { t } = useTranslation();

  return (
    <SideLink
      to="/account"
      label={t("workplace.nav.account", "Account")}
      icon={Settings}
      iconOnly={iconOnly}
      className={className}
    />
  );
}

function WorkplaceLayout({ children }: WorkplaceShellProps) {
  const { t, locale } = useTranslation();
  const { isAdmin } = useAuth();
  const { manages } = useCompany();
  const main = useRef<HTMLElement>(null);
  // A profile has a way back of its own, and on a phone its fields need the room
  const profile = useMatch("/profiles/:id");
  const offered = useMatch("/profiles/offered/:id");
  const inEditor = offered !== null || (profile !== null && profile.params.id !== "replace");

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
    // Last, so nothing moves when it appears
    ...(manages
      ? [
          { route: "/employees", label: t("company.employees.title"), icon: navIcons.employees },
          { route: "/offers", label: t("company.offers.title"), icon: navIcons.offers },
        ]
      : []),
  ];

  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <a
        href="#content"
        // Without "#content" in the address: a form with unsaved changes takes that for leaving
        onClick={(event) => {
          event.preventDefault();
          main.current?.focus();
        }}
        className="sr-only z-60 rounded-lg bg-primary text-primary-foreground focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:px-4 focus:py-2"
      >
        {t("workplace.skip")}
      </a>
      <aside className="border-b border-border/60 bg-muted/20 md:sticky md:top-0 md:flex md:h-screen md:w-56 md:shrink-0 md:flex-col md:overflow-y-auto md:border-b-0 md:border-r">
        <div className="flex h-14 shrink-0 items-center gap-2 border-b border-border/40 px-4 md:h-16">
          <a
            href={homeAddress(locale)}
            className="flex items-center gap-2 rounded-sm transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <FileText className="size-5 text-primary" />
            <span className="font-bold tracking-tight text-foreground">
              {t("meta.siteName", "CVKeeper")}
            </span>
          </a>
          {/* Phones: these share the logo's row; signing out is on the account page. The admin link comes first, so nothing moves when it appears */}
          <div className="ml-auto flex items-center gap-1">
            <NotificationBell />
          </div>
          <div className="flex items-center gap-1 md:hidden">
            {isAdmin && (
              <Suspense fallback={null}>
                <AdminLink iconOnly className="px-2" />
              </Suspense>
            )}
            <AccountLink iconOnly className="px-2" />
          </div>
        </div>

        {/* Phones: the sections side by side; wider screens: a column */}
        <nav className={cn("grid gap-1 p-2 md:flex md:flex-col", manages ? "grid-cols-4" : "grid-cols-2", inEditor && "max-md:hidden")}>
          {navItems.map((item) => (
            <NavLink key={item.route} to={item.route} label={item.label} icon={item.icon} narrow={manages} />
          ))}
        </nav>

        <div className="hidden space-y-2 p-4 md:block">
          <AccountLink className="w-full" />
          <LogoutButton className="w-full" />
          {/* Last, so nothing moves when it appears */}
          {isAdmin && (
            <Suspense fallback={null}>
              <AdminLink className="w-full" />
            </Suspense>
          )}
        </div>

        <p className="mt-auto hidden px-7 pb-4 text-xs text-muted-foreground md:block">
          {APP_VERSION}
        </p>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <main ref={main} id="content" tabIndex={-1} className="flex-1 p-4 outline-none sm:p-6">{children}</main>
        {/* Phones only: on wider screens some pages fill the window exactly, so it is in the sidebar. The space under it is for the feedback button */}
        <footer className="px-4 pb-16 text-center text-xs text-muted-foreground md:hidden">
          {APP_VERSION}
        </footer>
      </div>
      <FeedbackButton />
    </div>
  );
}
