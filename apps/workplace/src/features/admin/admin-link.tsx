import { ShieldCheck } from "lucide-react";
import { SideLink } from "../../components/side-link";
import { useAdminT } from "./i18n";

/** The way to the admin pages. Import it only lazily, for an admin (see `WorkplaceShell`). */
export default function AdminLink({ className, iconOnly }: { className?: string; iconOnly?: boolean }) {
  const { tr } = useAdminT();

  return (
    <SideLink to="/admin" label={tr("admin.menu")} icon={ShieldCheck} iconOnly={iconOnly} className={className} />
  );
}
