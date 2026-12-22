import { useCallback, useEffect, useState } from "react";
import { notifications } from "@mantine/notifications";
import { useSaveFile } from "../../downloads/save-file-context";
import { reportError } from "../../error-reports/report-error";
import { usePlanOffer } from "../../plans/offer-context";
import { useProfileT } from "../../profile-data/i18n";
import { printAllowance, type PrintAllowance, type PrintRequest } from "../api";
import { printFailureOf } from "../model/print-failure";
import { printProblemOf } from "../model/print-problem";
import { printResume } from "../print-resume";

/** A print usually takes a second; only a longer one needs a word. */
const SLOW_AFTER_MS = 3_000;

/** Downloads resumes as PDFs and tells how many the user may still get. */
export function usePdfDownload() {
  const { tr, locale } = useProfileT();
  const { offerPlans } = usePlanOffer();
  const { saveFile } = useSaveFile();
  const [printing, setPrinting] = useState(false);
  const [allowance, setAllowance] = useState<PrintAllowance>();

  // Only a hint: without an answer the server still decides
  const loadAllowance = useCallback(
    () => printAllowance().then(setAllowance, () => undefined),
    [],
  );

  useEffect(() => void loadAllowance(), [loadAllowance]);

  const download = async (fileName: string, request: PrintRequest) => {
    if (printing) return;
    setPrinting(true);
    let notice: string | undefined;
    const slow = setTimeout(() => {
      notice = notifications.show({
        loading: true,
        message: tr("resumeEditor.pdfQueued"),
        autoClose: false,
        withCloseButton: false,
      });
    }, SLOW_AFTER_MS);
    try {
      const { pdf, open } = await printResume(request);
      saveFile({ name: fileName, blob: pdf, open });
    } catch (error) {
      const failure = printFailureOf(error);
      if (failure) reportError(failure, "print");
      const { key, values, availableAt } = printProblemOf(error);
      const date = availableAt
        ? new Intl.DateTimeFormat(locale, { dateStyle: "long", timeStyle: "short" }).format(
            availableAt,
          )
        : "";
      const message = tr(key, { ...values, date });
      // Only the limit of the account comes with a date
      if (availableAt) offerPlans("PRINTS", message);
      else notifications.show({ color: "red", message });
    } finally {
      clearTimeout(slow);
      if (notice) notifications.hide(notice);
      setPrinting(false);
      void loadAllowance();
    }
  };

  return { printing, allowance, download };
}
