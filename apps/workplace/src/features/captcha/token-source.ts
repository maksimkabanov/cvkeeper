/** How long a submit waits: enough to tick the box when one is shown. */
export const TOKEN_TIMEOUT_MS = 60_000;

/** The captcha gave no token: it failed to load, failed or took too long. */
export class CaptchaError extends Error {
  constructor() {
    super("No captcha token");
    this.name = "CaptchaError";
  }
}

type State =
  | { kind: "waiting" }
  /** `undefined`: the captcha is off, no token is needed */
  | { kind: "ready"; token: string | undefined }
  | { kind: "failed" };

/**
 * Joins the widget, which gives tokens when it likes, with the form, which
 * needs one on submit. A token is good for one request, so `reset` after it.
 */
export function createTokenSource(timeoutMs = TOKEN_TIMEOUT_MS) {
  let state: State = { kind: "waiting" };
  const listeners = new Set<() => void>();

  const set = (next: State) => {
    state = next;
    listeners.forEach((listener) => listener());
  };

  return {
    ready: (token: string | undefined) => set({ kind: "ready", token }),
    fail: () => set({ kind: "failed" }),
    reset: () => set({ kind: "waiting" }),

    /** The token as soon as there is one; rejects with `CaptchaError`. */
    get: () =>
      new Promise<string | undefined>((resolve, reject) => {
        const finish = (settle: () => void) => {
          clearTimeout(timer);
          listeners.delete(check);
          settle();
        };
        const check = () => {
          const current = state;
          if (current.kind === "ready") finish(() => resolve(current.token));
          if (current.kind === "failed")
            finish(() => reject(new CaptchaError()));
        };
        const timer = setTimeout(
          () => finish(() => reject(new CaptchaError())),
          timeoutMs,
        );
        listeners.add(check);
        check();
      }),
  };
}
