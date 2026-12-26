import axios from "axios";
import { PrintFailedError } from "./print-failed";

/** A message for a print that gave no PDF: its key and placeholders. */
export type PrintProblem = {
  key: string;
  values?: Record<string, number>;
  /** When the next PDF may be printed: the `{date}` of the message. */
  availableAt?: Date;
  /** How many different names the account may have, when the resume has one more. */
  nameLimit?: number;
};

/** The next print would be refused too: a limit, or the api takes none now. */
export const refusesNext = (error: unknown): boolean =>
  axios.isAxiosError(error) && [401, 403, 429, 503].includes(error.response?.status ?? 0);

/**
 * Tells the limit of the account (403), too many prints in a short time (429)
 * a full queue (503) and a resume the renderer does not take from other
 * failures: trying again at once helps with none of them.
 */
export function printProblemOf(error: unknown): PrintProblem {
  if (error instanceof PrintFailedError) {
    return {
      key:
        error.problem === "REFUSED"
          ? "resumeEditor.pdfRefused"
          : "resumeEditor.pdfFailed",
    };
  }
  const response = axios.isAxiosError(error) ? error.response : undefined;
  switch (response?.status) {
    case 403: {
      const body = (response.data ?? {}) as {
        code?: unknown;
        metric?: unknown;
        limit?: unknown;
        availableAt?: unknown;
      };
      if (body.code === "LIMIT_REACHED" && body.metric === "names" && typeof body.limit === "number") {
        return { key: "nameLimit.print", values: { limit: body.limit }, nameLimit: body.limit };
      }
      return body.code === "LIMIT_REACHED" &&
        typeof body.limit === "number" &&
        typeof body.availableAt === "string"
        ? {
            key: "resumeEditor.pdfUsedUp",
            values: { limit: body.limit },
            availableAt: new Date(body.availableAt),
          }
        : { key: "resumeEditor.pdfFailed" };
    }
    case 429: {
      const seconds = Number(response.headers["retry-after"]);
      const minutes = seconds > 0 ? Math.ceil(seconds / 60) : 1;
      return { key: "resumeEditor.pdfLimit", values: { minutes } };
    }
    case 503:
      return { key: "resumeEditor.pdfBusy" };
    default:
      return { key: "resumeEditor.pdfFailed" };
  }
}
