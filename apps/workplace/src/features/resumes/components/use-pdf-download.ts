import { useCallback, useEffect, useState } from "react";
import { printAllowance, type PrintAllowance } from "../api";
import { usePrints } from "../prints-context";

/** Downloads resumes as PDFs and tells how many the user may still get. */
export function usePdfDownload() {
  const { printing, print } = usePrints();
  const [allowance, setAllowance] = useState<PrintAllowance>();

  // Only a hint: without an answer the server still decides
  const loadAllowance = useCallback(() => printAllowance().then(setAllowance, () => undefined), []);

  // At first and after each print
  useEffect(() => {
    if (!printing) void loadAllowance();
  }, [printing, loadAllowance]);

  return { printing, allowance, download: print };
}
