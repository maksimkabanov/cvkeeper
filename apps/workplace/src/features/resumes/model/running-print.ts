/** The print the browser tab waits for, so that a reload goes on with it. */
export type RunningPrint = {
  id: string;
  /** Of the PDF. */
  fileName: string;
  /** What the user was told about the time left (`nextNotice`). */
  notice?: number;
};

const KEY = "cvkeeper.print";

export function runningPrint(): RunningPrint | undefined {
  try {
    const { id, fileName, notice } = JSON.parse(
      sessionStorage.getItem(KEY) ?? "{}",
    ) as Partial<RunningPrint>;
    if (typeof id !== "string" || typeof fileName !== "string") return undefined;
    return { id, fileName, ...(typeof notice === "number" && { notice }) };
  } catch {
    return undefined;
  }
}

/** Without a storage a reload only loses the print, which the api then gives back. */
export function rememberPrint(print: RunningPrint | undefined): void {
  try {
    if (print) sessionStorage.setItem(KEY, JSON.stringify(print));
    else sessionStorage.removeItem(KEY);
  } catch {
    // See above
  }
}
