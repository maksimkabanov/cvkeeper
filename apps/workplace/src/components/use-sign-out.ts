import { useTranslation } from "@repo/i18n";
import { mayLeave } from "../features/unsaved/ask-to-leave";
import { useAuth } from "./auth-guard";

/** Signs out, after asking about unsaved changes. */
export function useSignOut(): () => Promise<void> {
  const { t } = useTranslation();
  const { logout } = useAuth();
  return async () => {
    if (await mayLeave(t)) await logout();
  };
}
