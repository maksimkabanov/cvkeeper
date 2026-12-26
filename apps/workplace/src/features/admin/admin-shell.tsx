import { Suspense } from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import { Badge, Button, Menu } from "@mantine/core";
import { ChevronDown } from "lucide-react";
import { NavLink } from "../../components/nav-link";
import { PageLoader } from "../../components/page-loader";
import { ShellFrame } from "../../components/shell-frame";
import { ADMIN_SECTIONS } from "./admin-sections";
import AdminSwitch from "./admin-switch";
import { useAdminT } from "./i18n";
import { useWaiting, WaitingContext } from "./waiting";

/** The interface of the admin: its sections in place of the menu of the user. */
export function AdminShell() {
  const { tr } = useAdminT();
  const { pathname } = useLocation();
  const open = ADMIN_SECTIONS.find(({ path }) => pathname === `/admin/${path}`);
  const { waiting, tell } = useWaiting(open?.path);

  const badgeOf = (count = 0) =>
    count > 0 && (
      <Badge size="sm" circle={count < 10} color="red.9" aria-label={tr("admin.waiting", { count })}>
        {count}
      </Badge>
    );
  const sections = ADMIN_SECTIONS.map(({ path, title, icon, waiting: section }) => ({
    path,
    icon,
    to: `/admin/${path}`,
    label: tr(title),
    badge: badgeOf(section && waiting[section]),
  }));
  const allWaiting = Object.values(waiting).reduce((sum, count) => sum + count, 0);
  const OpenIcon = open?.icon;

  return (
    <ShellFrame
      corner={
        <div className="ml-auto md:hidden">
          <AdminSwitch on iconOnly />
        </div>
      }
      menu={
        <nav aria-label={tr("admin.menu")} className="p-2">
          <div className="hidden flex-col gap-1 md:flex">
            {sections.map(({ path, to, label, icon, badge }) => (
              <NavLink key={path} to={to} label={label} icon={icon} badge={badge} />
            ))}
          </div>
          {/* Phones: six sections side by side do not fit, and the page needs the height */}
          <div className="md:hidden">
            <Menu width="target">
              <Menu.Target>
                <Button
                  fullWidth
                  h={40}
                  variant="default"
                  justify="space-between"
                  leftSection={OpenIcon && <OpenIcon className="size-4" />}
                  rightSection={
                    <span className="flex items-center gap-2">
                      {badgeOf(allWaiting)}
                      <ChevronDown className="size-4" />
                    </span>
                  }
                >
                  {open && tr(open.title)}
                </Button>
              </Menu.Target>
              <Menu.Dropdown>
                {sections.map(({ path, to, label, icon: Icon, badge }) => (
                  <Menu.Item
                    key={path}
                    component={Link}
                    to={to}
                    h={44}
                    aria-current={path === open?.path ? "page" : undefined}
                    className="aria-[current=page]:bg-muted"
                    leftSection={<Icon className="size-4" />}
                    rightSection={badge}
                  >
                    {label}
                  </Menu.Item>
                ))}
              </Menu.Dropdown>
            </Menu>
          </div>
        </nav>
      }
      bottom={<AdminSwitch on />}
    >
      <WaitingContext.Provider value={tell}>
        <Suspense fallback={<PageLoader />}>
          <Outlet />
        </Suspense>
      </WaitingContext.Provider>
    </ShellFrame>
  );
}
