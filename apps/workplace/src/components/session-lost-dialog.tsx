import { useState } from "react";
import { Text } from "@mantine/core";
import { useWindowEvent } from "@mantine/hooks";
import { useTranslation } from "@repo/i18n";
import {
  AuthCard,
  type AuthCardProps,
  type AuthPage,
} from "@repo/ui/components/auth-card";
import { Modal } from "../features/windows/windows";

/** Above every other dialog, as nothing works without a session, and above the notices, which cover its button on phones. */
const Z_INDEX = 500;

export type AuthHandlers = Pick<
  AuthCardProps,
  | "onSubmit"
  | "onVerifyEmail"
  | "onResendCode"
  | "onForgotPassword"
  | "onResetPassword"
  | "googleAddress"
>;

/**
 * Asks to sign in again over the page that was open when the session ended,
 * so its unsaved changes stay. The forms change in place: an address of their
 * own would take the page away.
 */
export function SessionLostDialog({
  email,
  handlers,
  onReturn,
}: {
  email: string;
  handlers: AuthHandlers;
  /** The user is back in this tab and may have signed in in another one. */
  onReturn: () => void;
}) {
  const { t } = useTranslation();
  const [page, setPage] = useState<AuthPage>("login");
  useWindowEvent("focus", onReturn);

  return (
    <Modal
      opened
      // Only signing in closes it; on top, it keeps Escape from the windows below
      onClose={() => undefined}
      withCloseButton={false}
      closeOnClickOutside={false}
      title={t("authCard.sessionLostTitle")}
      zIndex={Z_INDEX}
    >
      <Text size="sm" mb="md">
        {t("authCard.sessionLostText")}
      </Text>
      <AuthCard
        {...handlers}
        initialEmail={email}
        signInOnly
        page={page}
        onPageChange={setPage}
      />
    </Modal>
  );
}
