import type { PrintAllowance, PrintRequest } from "../api";
import type { LoadPrint } from "../prints-context";
import { allowanceLevel } from "./allowance";

type IsReady = (request: PrintRequest) => Promise<boolean>;

/**
 * Whether to go on with a download. One of the last PDFs is spent only when the
 * user agrees; with none left the api decides, as a kept PDF is still free.
 */
export async function maySpend(
  request: PrintRequest,
  allowance: PrintAllowance | undefined,
  isReady: IsReady,
  agrees: (allowance: PrintAllowance) => Promise<boolean>,
): Promise<boolean> {
  if (!allowance || allowanceLevel(allowance) !== "last") return true;
  // Without an answer the user is asked once too often, not too rarely
  if (await isReady(request).catch(() => false)) return true;
  return agrees(allowance);
}

/** Whether what is left is enough for several: those whose PDFs are kept need none. */
export async function enoughFor(
  prints: LoadPrint[],
  remaining: number,
  isReady: IsReady,
): Promise<boolean> {
  if (prints.length <= remaining) return true;
  let left = remaining;
  for (const load of prints) {
    // One that cannot be loaded is not printed either: that is told later
    const free = await load().then(
      ({ request }) => isReady(request),
      () => true,
    );
    if (!free) left -= 1;
    if (left < 0) return false;
  }
  return true;
}
