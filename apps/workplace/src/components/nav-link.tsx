import { Link, useLocation } from "react-router-dom";
import type { LucideIcon } from "lucide-react";
import { cn } from "@repo/ui/lib/utils";

type NavLinkProps = {
  to: string;
  label: string;
  icon: LucideIcon;
};

/** An item of the menu: the icon above the text on phones, beside it on wider screens. */
export function NavLink({ to, label, icon: Icon }: NavLinkProps) {
  const isActive = useLocation().pathname.startsWith(to);

  return (
    <Link
      to={to}
      aria-current={isActive ? "page" : undefined}
      className={cn(
        "flex min-w-0 flex-col items-center gap-1 rounded-lg px-1 py-1.5 text-xs transition-colors md:flex-row md:gap-2 md:px-3 md:py-2 md:text-sm",
        isActive
          ? "bg-primary text-primary-foreground"
          : "text-muted-foreground hover:bg-muted hover:text-foreground",
      )}
    >
      <Icon className="size-4 shrink-0" />
      <span className="max-w-full truncate">{label}</span>
    </Link>
  );
}
