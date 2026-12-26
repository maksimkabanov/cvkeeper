import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { notifications } from "@mantine/notifications";
import { nextNotice } from "@repo/api-client/wait-notice";
import { isFileGone } from "../../downloads/model/handover";
import { zip, type ZippedFile } from "../../downloads/model/zip";
import { useSaveFile } from "../../downloads/save-file-context";
import { reportError } from "../../error-reports/report-error";
import { useCompany } from "../../company/use-company";
import { useNameLimit } from "../../name-limit/name-limit-context";
import { usePlanOffer } from "../../plans/offer-context";
import { useProfileT } from "../../profile-data/i18n";
import { printAllowance, type PrintRequest } from "../api";
import { printFailureOf } from "../model/print-failure";
import { printProblemOf, refusesNext } from "../model/print-problem";
import { rememberPrint, runningPrint, type RunningPrint } from "../model/running-print";
import { addPrint, printedResume, type PrintJob } from "../print-resume";
import { PrintContext, type LoadPrint } from "../prints-context";

const NOTICE_ID = "print";
const BATCH_NOTICE_ID = "prints";
const TICK_MS = 1_000;

/** A reload would lose the PDFs that are ready. */
const askToStay = (event: BeforeUnloadEvent) => event.preventDefault();

/**
 * Makes PDFs for any page (`usePrints`), so a print outlives the dialog that
 * asked for it, and goes on with the one a reload has interrupted.
 */
export function PrintsProvider({ children }: { children: ReactNode }) {
  const { tr, locale } = useProfileT();
  const { offerPlans } = usePlanOffer();
  const { tellNameLimit } = useNameLimit();
  const { saveFile } = useSaveFile();
  const { latestNamedBrand } = useCompany();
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

  /** An anonymous resume comes with the company above it, any other gets what the company has chosen for them. */
  const start = async (request: PrintRequest) =>
    addPrint({ ...request, brand: request.brand ?? (await latestNamedBrand()) });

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

  /** Prints one after another, as the api does with those of one user, and saves what has come out as a ZIP. */
  const finishAll = async (prints: LoadPrint[], archiveName: string, onStart: () => void) => {
    const { remaining } = await printAllowance();
    if (remaining < prints.length) {
      offerPlans("PRINTS", tr("resumeEditor.pdfsTooFew", { count: prints.length, remaining }));
      return;
    }
    onStart();
    const files: ZippedFile[] = [];
    let problem: { error: unknown } | undefined;
    const show = (index: number) => {
      const notice = {
        id: BATCH_NOTICE_ID,
        loading: true,
        title: tr("resumeEditor.pdfsMaking", { number: index + 1, count: prints.length }),
        message: tr("resumeEditor.pdfsStay"),
        autoClose: false,
        withCloseButton: false,
      } as const;
      notifications.show(notice);
      notifications.update(notice);
    };
    window.addEventListener("beforeunload", askToStay);
    try {
      for (const [index, load] of prints.entries()) {
        show(index);
        try {
          const { fileName, request } = await load();
          const job = await start(request);
          const { pdf } = await printedResume(job.id, job, () => undefined);
          files.push({ name: fileName, data: new Uint8Array(await pdf.arrayBuffer()) });
        } catch (error) {
          problem ??= { error };
          if (refusesNext(error)) break;
        }
      }
    } finally {
      window.removeEventListener("beforeunload", askToStay);
      notifications.hide(BATCH_NOTICE_ID);
    }
    if (files.length > 0) saveFile({ name: archiveName, blob: zip(files) });
    if (!problem) return;
    if (files.length > 0) {
      const values = { ready: files.length, count: prints.length };
      notifications.show({ color: "orange", message: tr("resumeEditor.pdfsPartly", values) });
    }
    throw problem.error;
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
  const run = useRef({ start, finish, finishAll, oneAtATime });
  useEffect(() => {
    run.current = { start, finish, finishAll, oneAtATime };
  });

  const print = useCallback(
    (fileName: string, request: PrintRequest) =>
      run.current.oneAtATime(async () => {
        const job = await run.current.start(request);
        await run.current.finish({ id: job.id, fileName }, job);
      }),
    [],
  );

  const printAll = useCallback(
    (prints: LoadPrint[], archiveName: string, onStart: () => void) =>
      run.current.oneAtATime(() => run.current.finishAll(prints, archiveName, onStart)),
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

  const context = useMemo(() => ({ printing, print, printAll }), [printing, print, printAll]);
  return <PrintContext.Provider value={context}>{children}</PrintContext.Provider>;
}
