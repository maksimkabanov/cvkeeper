import { useTranslation } from "@repo/i18n";
import { Check, Circle, X } from "lucide-react";
import { PASSWORD_MIN_LENGTH, PASSWORD_REQUIREMENTS } from "../lib/password";

const LOOKS = {
  met: { Icon: Check, className: "text-green-700 dark:text-green-400", spoken: "authCard.passwordNeeds.met" },
  open: { Icon: Circle, className: "text-muted-foreground", spoken: undefined },
  missed: { Icon: X, className: "text-red-700 dark:text-red-400", spoken: "authCard.passwordNeeds.notMet" },
};

/**
 * What a new password needs, under its field: grey, green once met, and red when missing after an attempt to send the
 * form (`attempted`). A screen reader is told of each change, also of a refusal when the field already has the focus.
 * Made of `span`, as the description of a Mantine field is a paragraph.
 */
export function PasswordHint({ password, attempted }: { password: string; attempted: boolean }) {
  const { t } = useTranslation();
  return (
    <span className="block space-y-1.5 text-xs text-muted-foreground">
      <span className="block">{t("authCard.passwordHint")}</span>
      <span role="list" aria-live="polite" className="block space-y-1">
        {Object.entries(PASSWORD_REQUIREMENTS).map(([name, isMet]) => {
          const state = isMet(password) ? "met" : attempted ? "missed" : "open";
          const { Icon, className, spoken } = LOOKS[state];
          return (
            <span
              key={name}
              role="listitem"
              aria-atomic
              data-state={state}
              className={`flex items-start gap-1.5 ${className}`}
            >
              <Icon aria-hidden className="mt-0.5 size-3 shrink-0" />
              <span>
                {t(`authCard.passwordNeeds.${name}`).replace("{min}", String(PASSWORD_MIN_LENGTH))}
                {spoken && <span className="sr-only"> ({t(spoken)})</span>}
              </span>
            </span>
          );
        })}
      </span>
    </span>
  );
}
