import axios from "axios";
import type { AuthService } from "@repo/api-client";
import { isSessionUnknown } from "@repo/api-client/refresh-on-unauthorized";

export type Account = Awaited<ReturnType<typeof AuthService.authControllerMe>>;

/** How long to wait before asking again after a request without an answer. */
export const RETRY_DELAY_MS = 3_000;

/** Whether the answer says that nobody is signed in: 404 is an account deleted while its access token still works. */
function isSignedOut(error: unknown): boolean {
  if (!axios.isAxiosError(error)) return false;
  const status = error.response?.status;
  return status === 404 || (status === 401 && !isSessionUnknown(error));
}

/**
 * The account of the session, or `undefined` when there is none. Only an answer says that: without a connection, or while
 * the service is away, it asks again until there is an answer, as a sign-in form would tell a signed-in user that
 * their session is gone. `onLost` gets the number of requests in a row that failed. Asked with axios itself, as the
 * generated client drops the error `isSessionUnknown` knows.
 */
export async function loadAccount(
  signal: AbortSignal,
  onLost: (times: number) => void,
): Promise<Account | undefined> {
  for (let lost = 1; ; lost += 1) {
    try {
      return (await axios.get<Account>("/api/auth/me")).data;
    } catch (error) {
      signal.throwIfAborted();
      if (isSignedOut(error)) return undefined;
      onLost(lost);
      await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
      signal.throwIfAborted();
    }
  }
}
