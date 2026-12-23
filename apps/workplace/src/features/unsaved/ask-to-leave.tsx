import { Text } from "@mantine/core";
import { modals } from "@mantine/modals";

/** Translates a key, as `t` of `@repo/i18n`. */
type Translate = (key: string) => string;

/** How many mounted pages hold unsaved changes. */
let unsavedPages = 0;

/** Counts a page with unsaved changes until the returned function is called. */
export function holdUnsaved(): () => void {
  unsavedPages += 1;
  return () => {
    unsavedPages -= 1;
  };
}

export function hasUnsaved(): boolean {
  return unsavedPages > 0;
}

/** Asks whether to leave and lose the changes; closing the question means "stay". */
export function askToLeave(t: Translate): Promise<boolean> {
  return new Promise((resolve) => {
    modals.openConfirmModal({
      title: t("unsaved.title"),
      children: <Text size="sm">{t("unsaved.text")}</Text>,
      labels: { confirm: t("unsaved.leave"), cancel: t("unsaved.stay") },
      confirmProps: { color: "red" },
      onConfirm: () => resolve(true),
      // Also called after `onConfirm`, when the promise is already settled
      onClose: () => resolve(false),
    });
  });
}

/**
 * For actions that drop the page without a navigation, such as signing out:
 * true when nothing is unsaved or the user agrees to lose it.
 */
export async function mayLeave(t: Translate): Promise<boolean> {
  return !hasUnsaved() || askToLeave(t);
}
