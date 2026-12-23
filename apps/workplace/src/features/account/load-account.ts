import { AuthService } from "@repo/api-client";

type Account = Awaited<ReturnType<typeof AuthService.authControllerMe>>;

/** How long to wait before asking again after a request without an answer. */
export const RETRY_DELAY_MS = 3_000;

/**
 * The account of the session, or `undefined` when there is none. Only a 401 says that: without a connection, or while
 * the service is away, it asks again until there is an answer, as a sign-in form would tell a signed-in user that
 * their session is gone. `onLost` gets the number of requests in a row that failed.
 */
export async function loadAccount(
  signal: AbortSignal,
  onLost: (times: number) => void,
): Promise<Account | undefined> {
  for (let lost = 1; ; lost += 1) {
    try {
      return await AuthService.authControllerMe();
    } catch (error) {
      signal.throwIfAborted();
      if ((error as { status?: unknown } | null)?.status === 401) return undefined;
      onLost(lost);
      await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
      signal.throwIfAborted();
    }
  }
}
