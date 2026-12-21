import axios from "axios";
import { PrintFailedError } from "./print-failed";

/**
 * What to report about a print that failed where no service could see it: a
 * lost connection, or an answer of the gateway or Cloudflare (502, 504, 413).
 * The services put `statusCode` in their refusals and report their own
 * failures, so those are `undefined` here.
 */
export function printFailureOf(error: unknown): unknown {
  if (error instanceof PrintFailedError) return undefined;
  if (!axios.isAxiosError(error)) return error;
  const { response } = error;
  if (!response) return new Error("api did not answer");
  const body: unknown = response.data;
  if (typeof body === "object" && body !== null && "statusCode" in body) return undefined;
  return new Error(`api answered ${response.status}`);
}
