import axios from "axios";

/** A message for a print that gave no PDF: its key and placeholders. */
export type PrintProblem = {
  key: string;
  values?: Record<string, number>;
  /** When the next PDF may be printed: the `{date}` of the message. */
  availableAt?: Date;
};

/**
 * Tells the limit of the account (403), too many prints in a short time (429)
 * and a busy renderer (503) from other failures: trying again at once helps
 * with none of them.
 */
export function printProblemOf(error: unknown): PrintProblem {
  const response = axios.isAxiosError(error) ? error.response : undefined;
  switch (response?.status) {
    case 403: {
      const body = (response.data ?? {}) as {
        code?: unknown;
        limit?: unknown;
        availableAt?: unknown;
      };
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
