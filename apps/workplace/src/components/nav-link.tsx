import type { ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import type { LucideIcon } from "lucide-react";
import { cn } from "@repo/ui/lib/utils";

type NavLinkProps = {
  to: string;
  label: string;
  icon: LucideIcon;
  /** One of four on phones: its text needs the room of the icon. */
  narrow?: boolean;
  /** At its end. */
  badge?: ReactNode;
};

/** An item of the menu: in the middle of its part of the row on phones, one below the other on wider screens. */
export function NavLink({ to, label, icon: Icon, narrow = false, badge }: NavLinkProps) {
  const isActive = useLocation().pathname.startsWith(to);

  return (
    <Link
      to={to}
      aria-current={isActive ? "page" : undefined}
      className={cn(
        "flex min-w-0 items-center gap-2 rounded-lg px-3 py-2 text-sm transition-colors max-md:justify-center",
        narrow && "max-md:px-1 max-md:text-xs",
        isActive
          ? "bg-primary text-primary-foreground"
          : "text-muted-foreground hover:bg-muted hover:text-foreground",
      )}
    >
      <Icon className={cn("size-4 shrink-0", narrow && "max-md:hidden")} />
      <span className="max-w-full truncate">{label}</span>
      {badge && <span className="ml-auto flex shrink-0">{badge}</span>}
    </Link>
  );
}
