import { useEffect, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Switch } from "@mantine/core";
import { ShieldCheck } from "lucide-react";
import { useAuth } from "../../components/auth-guard";
import { useAdminT } from "./i18n";
import { placeOf, rememberPlace } from "./places";

type AdminSwitchProps = {
  /** Whether the interface of the admin is the one that is open. */
  on?: boolean;
  /** Without the text, for the narrow top bar of phones. */
  iconOnly?: boolean;
};

/**
 * Changes between the interface of the user and that of the admin, each time to the page left there. Import it only
 * lazily, for an admin (see `WorkplaceShell`).
 */
export default function AdminSwitch({ on = false, iconOnly = false }: AdminSwitchProps) {
  const { tr } = useAdminT();
  const { accountId } = useAuth();
  const { pathname, search, hash, state } = useLocation();
  const navigate = useNavigate();
  const input = useRef<HTMLInputElement>(null);

  // It is another switch after the change, and the keyboard should stay on it. The one hidden at this width takes no focus
  const switched = (state as { switched?: boolean } | null)?.switched === true;
  useEffect(() => {
    if (switched) input.current?.focus({ preventScroll: true });
  }, [switched]);

  const change = () => {
    rememberPlace(on ? "admin" : "user", accountId, pathname + search + hash);
    void navigate(placeOf(on ? "user" : "admin", accountId), { state: { switched: true } });
  };

  const text = tr("admin.menu");
  return (
    <Switch
      ref={input}
      checked={on}
      onChange={change}
      size="md"
      thumbIcon={<ShieldCheck className="size-3 text-neutral-700" />}
      aria-label={iconOnly ? text : undefined}
      label={iconOnly ? undefined : text}
      labelPosition="left"
      className={iconOnly ? "flex h-10 w-13 items-center justify-end" : "px-7 py-3"}
      classNames={{ body: iconOnly ? undefined : "justify-between", track: "cursor-pointer", label: "cursor-pointer" }}
    />
  );
}
