import type { PrintAllowance } from "../api";

/** From here on the number of PDFs left is shown: above it, it would only put people off. */
const LOW = 5;

/** The last ones, which must not be missed. */
const LAST = 2;

/** After this many PDFs the user knows what the preview is for. */
const HINTS = 3;

/** How loudly to tell what is left; `undefined` while there is plenty. */
export function allowanceLevel({
  remaining,
}: PrintAllowance): "low" | "last" | "none" | undefined {
  if (remaining === 0) return "none";
  if (remaining <= LAST) return "last";
  return remaining <= LOW ? "low" : undefined;
}

/** What is left in words, once there is little: a key and its placeholders. */
export function allowanceText(
  allowance: PrintAllowance,
  locale: string,
): { key: string; values: Record<string, string | number> } | undefined {
  const { limit, remaining, renewsAt, availableAt } = allowance;
  const level = allowanceLevel(allowance);
  if (!level) return undefined;
  const dateText = (date: string) =>
    new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(new Date(date));
  if (level === "none" && availableAt) {
    return { key: "resumeEditor.pdfNoneLeft", values: { date: dateText(availableAt) } };
  }
  return level === "last" && renewsAt
    ? { key: "resumeEditor.pdfLastLeft", values: { remaining, limit, date: dateText(renewsAt) } }
    : { key: "resumeEditor.pdfLeft", values: { remaining, limit } };
}

/** Whether to say that the preview shows the PDF, so none is spent on checking the layout. */
export const needsPreviewHint = ({ limit, remaining }: PrintAllowance) =>
  limit - remaining < HINTS;
