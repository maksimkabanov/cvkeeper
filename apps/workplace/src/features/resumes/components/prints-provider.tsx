import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { notifications } from "@mantine/notifications";
import { nextNotice } from "@repo/api-client/wait-notice";
import { isFileGone } from "../../downloads/model/handover";
import { useSaveFile } from "../../downloads/save-file-context";
import { reportError } from "../../error-reports/report-error";
import { useNameLimit } from "../../name-limit/name-limit-context";
import { usePlanOffer } from "../../plans/offer-context";
import { useProfileT } from "../../profile-data/i18n";
import type { PrintRequest } from "../api";
import { printFailureOf } from "../model/print-failure";
import { printProblemOf } from "../model/print-problem";
import { rememberPrint, runningPrint, type RunningPrint } from "../model/running-print";
import { addPrint, printedResume, type PrintJob } from "../print-resume";
import { PrintContext } from "../prints-context";

const NOTICE_ID = "print";
const TICK_MS = 1_000;

/**
 * Makes PDFs for any page (`usePrints`), so a print outlives the dialog that
 * asked for it, and goes on with the one a reload has interrupted.
 */
export function PrintsProvider({ children }: { children: ReactNode }) {
  const { tr, locale } = useProfileT();
  const { offerPlans } = usePlanOffer();
  const { tellNameLimit } = useNameLimit();
  const { saveFile } = useSaveFile();
  const [printing, setPrinting] = useState(false);
  const busy = useRef(false);

  const showProblem = (error: unknown) => {
    const failure = printFailureOf(error);
    if (failure) reportError(failure, "print");
    const { key, values, availableAt, nameLimit } = printProblemOf(error);
    if (nameLimit !== undefined) {
      tellNameLimit(nameLimit, "print");
      return;
    }
    const date = availableAt
      ? new Intl.DateTimeFormat(locale, {
          dateStyle: "long",
          timeStyle: "short",
        }).format(availableAt)
      : "";
    const message = tr(key, { ...values, date });
    // Only the limit of the account comes with a date
    if (availableAt) offerPlans("PRINTS", message);
    else notifications.show({ color: "red", message });
  };

  /** Waits for a print, telling about how long it takes, and gives the PDF to the user. */
  const finish = async (print: RunningPrint, job?: PrintJob) => {
    const started = Date.now();
    let shown = print.notice;
    // Unknown at first after a reload
    let answer = job && { left: job.secondsLeft ?? 0, at: started };

    const show = () => {
      const message =
        shown === 0
          ? tr("resumeEditor.pdfUnderMinute")
          : tr("resumeEditor.pdfMinutes", { minutes: shown ?? 0 });
      const notice = {
        id: NOTICE_ID,
        loading: true,
        title: tr("resumeEditor.pdfWaiting"),
        message,
        autoClose: false,
        withCloseButton: false,
      } as const;
      // Showing one that is there changes nothing, and updating one that is not neither
      notifications.show(notice);
      notifications.update(notice);
    };
    const tick = () => {
      if (!answer) return;
      const now = Date.now();
      const next = nextNotice(shown, {
        waited: (now - started) / 1000,
        left: Math.max(0, answer.left - (now - answer.at) / 1000),
      });
      if (next === shown) return;
      shown = next;
      rememberPrint({ ...print, notice: next });
      show();
    };

    rememberPrint(print);
    if (shown !== undefined) show();
    const ticking = setInterval(tick, TICK_MS);
    try {
      const { pdf, open } = await printedResume(print.id, job, ({ secondsLeft }) => {
        answer = { left: secondsLeft ?? 0, at: Date.now() };
      });
      saveFile({ name: print.fileName, blob: pdf, open });
    } finally {
      clearInterval(ticking);
      notifications.hide(NOTICE_ID);
      rememberPrint(undefined);
    }
  };

  const oneAtATime = async (work: () => Promise<void>) => {
    if (busy.current) return;
    busy.current = true;
    setPrinting(true);
    try {
      await work();
    } catch (error) {
      showProblem(error);
    } finally {
      busy.current = false;
      setPrinting(false);
    }
  };

  // The latest functions, as the language may change while the page is open
  const run = useRef({ finish, oneAtATime });
  useEffect(() => {
    run.current = { finish, oneAtATime };
  });

  const print = useCallback(
    (fileName: string, request: PrintRequest) =>
      run.current.oneAtATime(async () => {
        const job = await addPrint(request);
        await run.current.finish({ id: job.id, fileName }, job);
      }),
    [],
  );

  useEffect(() => {
    const interrupted = runningPrint();
    if (!interrupted) return;
    void run.current.oneAtATime(async () => {
      try {
        await run.current.finish(interrupted);
      } catch (error) {
        // Too old, or of another account: nobody waits for it here
        if (!isFileGone(error)) throw error;
      }
    });
  }, []);

  const context = useMemo(() => ({ printing, print }), [printing, print]);
  return <PrintContext.Provider value={context}>{children}</PrintContext.Provider>;
}
