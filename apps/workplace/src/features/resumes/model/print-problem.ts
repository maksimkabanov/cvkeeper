import axios from "axios";

/** A message for a print that gave no PDF: its key and placeholders. */
export type PrintProblem = { key: string; values?: Record<string, number> };

/**
 * Tells the user's own limit (429) and a busy renderer (503) from other
 * failures: trying again at once helps with neither.
 */
export function printProblemOf(error: unknown): PrintProblem {
  const response = axios.isAxiosError(error) ? error.response : undefined;
  switch (response?.status) {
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
