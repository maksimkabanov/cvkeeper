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

/** Whether to say that the preview shows the PDF, so none is spent on checking the layout. */
export const needsPreviewHint = ({ limit, remaining }: PrintAllowance) =>
  limit - remaining < HINTS;
