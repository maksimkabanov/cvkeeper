import { type ComponentType, lazy, Suspense } from "react";
import { cn } from "@repo/ui/lib/utils";
import {
  Briefcase,
  History,
  Handshake,
  User,
  Users,
  Link2,
  LogOut,
  Settings,
} from "lucide-react";
import { useAuth } from "./auth-guard";
import { NavLink } from "./nav-link";
import { PageLoader } from "./page-loader";
import { ShellFrame } from "./shell-frame";
import { SideLink } from "./side-link";
import { useSignOut } from "./use-sign-out";
import { Outlet, useMatch } from "react-router";
import { useTranslation } from "@repo/i18n";
import { NotificationBell } from "../features/company/notification-bell";
import { useCompany } from "../features/company/use-company";
import { WaitingResults } from "../features/waiting-results/waiting-results";
import { WaitingResultsProvider } from "../features/waiting-results/waiting-results-provider";
import { useHasSkills } from "../features/skills/use-has-skills";
import { useVacanciesShown } from "../features/vacancies/use-vacancies-shown";
import { FeedbackButton } from "../features/feedback/feedback-button";

/**
 * Downloaded and rendered only for an admin, so it never flashes for the others.
 * If it does not load, the page works without it.
 */
const AdminSwitch = lazy<ComponentType<{ iconOnly?: boolean }>>(() =>
  import("../features/admin/admin-switch").catch(() => ({ default: () => null })),
);

const navIcons = {
  profiles: User,
  links: Link2,
  experience: History,
  employees: Users,
  offers: Handshake,
  vacancies: Briefcase,
} as const;

function LogoutButton({ className }: { className?: string }) {
  const { t } = useTranslation();
  const signOut = useSignOut();

  return (
    <button
      type="button"
      onClick={() => void signOut()}
      className={cn(
        "flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-primary/10 hover:text-foreground cursor-pointer",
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

/** The menu of the user around the page of the address. */
export function WorkplaceShell() {
  const { t } = useTranslation();
  const { isAdmin } = useAuth();
  const { manages, mayEdit } = useCompany();
  const hasSkills = useHasSkills();
  const hasVacancies = useVacanciesShown();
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
    // Who only reads profiles shares none
    ...(mayEdit ? [{ route: "/links", label: t("workplace.nav.links"), icon: navIcons.links }] : []),
    // Last, so nothing moves when they appear
    ...(hasSkills ? [{ route: "/experience", label: t("workplace.nav.experience"), icon: navIcons.experience }] : []),
    ...(manages
      ? [
          { route: "/employees", label: t("company.employees.title"), icon: navIcons.employees },
          { route: "/offers", label: t("company.offers.title"), icon: navIcons.offers },
        ]
      : []),
    ...(hasVacancies ? [{ route: "/vacancies", label: t("workplace.nav.vacancies"), icon: navIcons.vacancies }] : []),
  ];
  const crowded = navItems.length > 3;

  return (
    <WaitingResultsProvider>
      <ShellFrame
        corner={
          <>
            {/* Phones: these share the logo's row; signing out is on the account page */}
            <div className="ml-auto flex items-center gap-1">
              <NotificationBell />
            </div>
            <div className="flex items-center gap-1 md:hidden">
              <AccountLink iconOnly className="px-2" />
              {isAdmin && (
                // As wide as the switch, so nothing moves when it appears
                <Suspense fallback={<span className="w-13" />}>
                  <AdminSwitch iconOnly />
                </Suspense>
              )}
            </div>
          </>
        }
        menu={
          <>
            {/* Phones: the sections side by side; wider screens: a column */}
            <nav
              className={cn(
                // Each as wide as its text, so that five fit on a phone
                "grid auto-cols-auto grid-flow-col gap-1 p-2 md:flex md:flex-col",
                inEditor && "max-md:hidden",
              )}
            >
              {navItems.map((item) => (
                <NavLink key={item.route} to={item.route} label={item.label} icon={item.icon} narrow={crowded} />
              ))}
            </nav>
            {/* In the editor too: it is there only while something waits */}
            <WaitingResults />

            <div className="hidden space-y-2 p-4 md:block">
              <AccountLink className="w-full" />
              <LogoutButton className="w-full" />
            </div>
          </>
        }
        bottom={
          isAdmin && (
            <Suspense fallback={null}>
              <AdminSwitch />
            </Suspense>
          )
        }
      >
        <Suspense fallback={<PageLoader />}>
          <Outlet />
        </Suspense>
      </ShellFrame>
      <FeedbackButton />
    </WaitingResultsProvider>
  );
}
