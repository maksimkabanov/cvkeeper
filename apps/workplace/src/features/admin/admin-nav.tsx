import { CreditCard, MessageSquareText, Users } from "lucide-react";
import { useTranslation } from "@repo/i18n";
import { NavLink } from "../../components/nav-link";

const ITEMS = [
  { to: "/admin/users", title: "admin.users.title", icon: Users },
  { to: "/admin/plan-requests", title: "admin.planRequests.title", icon: CreditCard },
  { to: "/admin/feedback", title: "admin.feedback.title", icon: MessageSquareText },
];

/** The menu of the admin pages. Import it only lazily, for an admin (see `WorkplaceShell`). */
export default function AdminNav() {
  const { t } = useTranslation();

  return (
    <nav
      aria-label={t("admin.menu")}
      className="grid auto-cols-fr grid-flow-col gap-1 border-t border-border/40 p-2 md:flex md:flex-col"
    >
      {ITEMS.map(({ to, title, icon }) => (
        <NavLink key={to} to={to} label={t(title)} icon={icon} />
      ))}
    </nav>
  );
}
