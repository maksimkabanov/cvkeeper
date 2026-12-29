import { Link, useLocation } from "react-router";
import type { LucideIcon } from "lucide-react";
import { cn } from "@repo/ui/lib/utils";

type SideLinkProps = {
  to: string;
  label: string;
  icon: LucideIcon;
  className?: string;
  /** Only the icon, for the narrow top bar of phones. */
  iconOnly?: boolean;
};

/** A link beside the main menu: in the logo's row on phones, under the menu on wider screens. */
export function SideLink({ to, label, icon: Icon, className, iconOnly = false }: SideLinkProps) {
  const isActive = useLocation().pathname.startsWith(to);

  return (
    <Link
      to={to}
      aria-current={isActive ? "page" : undefined}
      aria-label={iconOnly ? label : undefined}
      title={iconOnly ? label : undefined}
      className={cn(
        "flex items-center gap-2 rounded-lg px-3 py-2 text-sm transition-colors",
        isActive
          ? "bg-background font-medium text-primary shadow-xs ring-1 ring-border"
          : "text-muted-foreground hover:bg-primary/10 hover:text-foreground",
        className,
      )}
    >
      <Icon className="size-4" />
      {!iconOnly && label}
    </Link>
  );
}
