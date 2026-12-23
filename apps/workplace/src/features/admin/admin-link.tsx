import { ShieldCheck } from "lucide-react";
import { useTranslation } from "@repo/i18n";
import { SideLink } from "../../components/side-link";

/** The way to the admin pages. Import it only lazily, for an admin (see `WorkplaceShell`). */
export default function AdminLink({ className, iconOnly }: { className?: string; iconOnly?: boolean }) {
  const { t } = useTranslation();

  return (
    <SideLink to="/admin" label={t("admin.menu")} icon={ShieldCheck} iconOnly={iconOnly} className={className} />
  );
}
