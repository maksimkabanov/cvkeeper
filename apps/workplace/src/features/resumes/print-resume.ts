import axios from "axios";
import type { PrintsService } from "@repo/api-client";
import type { PrintRequest } from "./api";
import { PrintFailedError } from "./model/print-failed";

type PrintJob = Awaited<ReturnType<typeof PrintsService.printsControllerAdd>>;

const JOBS = "/api/prints/jobs";

/** Requests in a row that may get no answer before the print is given up. */
const LOST_ANSWERS_MAX = 5;
const RETRY_DELAY_MS = 2_000;

/**
 * The resume as an A4 PDF, counted against the user's limit. The print waits
 * in the queue of the API, so a connection lost meanwhile does not lose it:
 * only the first request, which counts the print, is never repeated.
 *
 * Asked with axios itself: the generated client reads every answer as text,
 * which breaks binary data. The global axios instance still refreshes the
 * session.
 */
export async function printResume(request: PrintRequest): Promise<Blob> {
  let { data: job } = await axios.post<PrintJob>(JOBS, request);
  const url = `${JOBS}/${encodeURIComponent(job.id)}`;
  while (job.status === "QUEUED" || job.status === "RUNNING") {
    // Answers when the print is over, or after 25 seconds
    ({ data: job } = await patiently(() => axios.get<PrintJob>(url)));
  }
  if (job.status === "FAILED") throw new PrintFailedError(job.problem);
  const { data } = await patiently(() =>
    axios.get<Blob>(`${url}/pdf`, { responseType: "blob" }).catch(readRefusal),
  );
  return data;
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
