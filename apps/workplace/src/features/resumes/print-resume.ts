import axios from "axios";
import type { PrintsService } from "@repo/api-client";
import type { PrintRequest } from "./api";
import { downloadAddress } from "../downloads/download-address";
import { PrintFailedError } from "./model/print-failed";

export type PrintJob = Awaited<ReturnType<typeof PrintsService.printsControllerAdd>>;

const JOBS = "/api/prints/jobs";

/** A printed PDF, which the API keeps for a week. */
export type PrintedResume = { pdf: Blob; open: () => Promise<void> };

/** Requests in a row that may get no answer before the print is given up. */
const LOST_ANSWERS_MAX = 5;
const RETRY_DELAY_MS = 2_000;

/**
 * Asks for an A4 PDF of the resume, counted against the user's limit unless
 * the API still has the PDF of the same resume. Never repeat it: the PDF may be
 * gone, and the request then counts another print.
 *
 * Asked with axios itself: the generated client reads every answer as text,
 * which breaks binary data. The global axios instance still refreshes the
 * session.
 */
export async function addPrint(request: PrintRequest): Promise<PrintJob> {
  return (await axios.post<PrintJob>(JOBS, request)).data;
}

/**
 * The PDF of a print once it is there. The print waits in the database of the
 * API, so neither a lost connection nor a reload within 15 seconds loses it.
 * `job` is its last known state; `onWait` gets each later one.
 */
export async function printedResume(
  id: string,
  job: PrintJob | undefined,
  onWait: (job: PrintJob) => void,
): Promise<PrintedResume> {
  const url = `${JOBS}/${encodeURIComponent(id)}`;
  while (!job || job.status === "QUEUED" || job.status === "RUNNING") {
    // Answers when the print is over, or after 25 seconds
    ({ data: job } = await patiently(() => axios.get<PrintJob>(url)));
    onWait(job);
  }
  if (job.status === "FAILED") throw new PrintFailedError(job.problem);
  const { data } = await patiently(() =>
    axios.get<Blob>(`${url}/pdf`, { responseType: "blob" }).catch(readRefusal),
  );
  return { pdf: data, open: () => openPdf(url) };
}

/**
 * Downloads the PDF from its own address, which counts no new print. The print
 * is asked for first: that renews the session, which a frame cannot do, and
 * tells when the PDF is gone.
 */
async function openPdf(url: string): Promise<void> {
  await patiently(() => axios.get<PrintJob>(url));
  downloadAddress(`${url}/pdf`);
}

/** Repeats a request that got no answer of the API. */
async function patiently<T>(ask: () => Promise<T>): Promise<T> {
  for (let lost = 1; ; lost += 1) {
    try {
      return await ask();
    } catch (error) {
      if (!isLost(error) || lost >= LOST_ANSWERS_MAX) throw error;
      await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
    }
  }
}

/** No answer at all, or one of the gateway while the API is away. */
function isLost(error: unknown): boolean {
  if (!axios.isAxiosError(error)) return false;
  const status = error.response?.status;
  return status === undefined || (status >= 502 && status <= 504);
}

/** The body of a refusal comes as a blob too. */
async function readRefusal(error: unknown): Promise<never> {
  if (axios.isAxiosError(error) && error.response?.data instanceof Blob) {
    error.response.data = parsed(await error.response.data.text());
  }
  throw error;
}

function parsed(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}
