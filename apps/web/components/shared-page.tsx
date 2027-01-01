"use client";

import {
  type ReactNode,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import Link from "next/link";
import axios from "axios";
import {
  installRefreshOnUnauthorized,
  isSessionUnknown,
} from "@repo/api-client/refresh-on-unauthorized";
import type { WaitNotice } from "@repo/api-client/wait-notice";
import { buttonClass } from "./button-link";
import { NotFoundSheet } from "./not-found-sheet";

/** Height of one A4 page at 96 dpi: the frame's size until the page says its own. */
const PAGE_HEIGHT = 1123;

/** Sends the requests of the pages behind links. */
export const client = axios.create();
// A page for signed-in users answers 401 also when only the access token is over
installRefreshOnUnauthorized(client);

export type Problem = "missing" | "signIn" | "failed";

const PROBLEM_OF_STATUS: Record<number, Problem> = {
  401: "signIn",
  404: "missing",
};

const statusOf = (error: unknown) =>
  axios.isAxiosError(error) ? error.response?.status : undefined;

/** Why the page behind a link cannot be shown any more; undefined for a failure of the moment. */
export const problemOf = (error: unknown): Problem | undefined =>
  PROBLEM_OF_STATUS[statusOf(error) ?? 0];

/**
 * The same request for a draft, which the api hides from a manager whose access token is over: the second try has a new
 * one.
 */
export async function asManager<T>(request: () => Promise<T>): Promise<T> {
  try {
    return await request();
  } catch (error) {
    if (problemOf(error) !== "missing") throw error;
    try {
      await client.get("/api/auth/me");
    } catch (failure) {
      if (statusOf(failure) === 401 && !isSessionUnknown(failure)) throw error;
      // Nobody knows who asks: no reason to say that the draft is gone
      throw new Error("The session could not be checked", { cause: failure });
    }
    return request();
  }
}

export type WaitTexts = {
  loading: string;
  busy: string;
  underMinute: string;
  minutes: string;
};

export type MessageTexts = Record<Problem, { title: string; text: string }> &
  WaitTexts & { retry: string; signInButton: string; home: string };

const timeLeft = (texts: WaitTexts, minutes: number) =>
  minutes === 0
    ? texts.underMinute
    : texts.minutes.replace("{minutes}", String(minutes));

/** "Back" after signing in may bring the page as it was left: it has to be asked for again. */
export function useReturn(onReturn: () => void) {
  const latest = useRef(onReturn);
  useEffect(() => {
    latest.current = onReturn;
  });
  useEffect(() => {
    const onShow = ({ persisted }: PageTransitionEvent) => {
      if (persisted) latest.current();
    };
    window.addEventListener("pageshow", onShow);
    return () => window.removeEventListener("pageshow", onShow);
  }, []);
}

/** How long a refusal is shown. */
const REFUSAL_SHOWN_MS = 8_000;

export type DownloadTexts = Record<
  "download" | "busy" | "limit" | "failed",
  string
>;

export type Waiting = {
  client: typeof client;
  signal: AbortSignal;
  onNotice: (notice: WaitNotice) => void;
};

type DownloadState = {
  making: boolean;
  notice?: WaitNotice;
  refusal?: "limit" | "failed";
};

/**
 * Has files made, which may take a while, and downloads them. Each is known by a key, so that it goes on while its
 * button is off the screen.
 */
export function useDownloads(
  /** The link was closed, or the session is over. */
  onClosed: (problem: Problem) => void,
) {
  const [states, setStates] = useState<Record<string, DownloadState>>({});
  const left = useRef<AbortController>(undefined);
  useEffect(() => {
    const page = (left.current = new AbortController());
    return () => page.abort();
  }, []);

  const start = async (
    key: string,
    addressOf: (waiting: Waiting) => Promise<string>,
  ) => {
    const signal = left.current?.signal;
    if (!signal) return;
    const show = (state: DownloadState) =>
      setStates((current) => ({ ...current, [key]: state }));
    show({ making: true });
    try {
      const address = await addressOf({
        client,
        signal,
        onNotice: (notice) => show({ making: true, notice }),
      });
      show({ making: false });
      // Its own address, as browsers inside apps ignore `blob:` downloads
      const link = document.createElement("a");
      link.href = address;
      link.download = "";
      link.click();
    } catch (error) {
      if (signal.aborted) return;
      const refused: DownloadState = {
        making: false,
        refusal: statusOf(error) === 403 ? "limit" : "failed",
      };
      show(refused);
      setTimeout(
        () =>
          setStates((current) =>
            current[key] === refused
              ? { ...current, [key]: { making: false } }
              : current,
          ),
        REFUSAL_SHOWN_MS,
      );
      const problem = problemOf(error);
      if (problem) onClosed(problem);
    }
  };

  return {
    of: (key: string): DownloadState => states[key] ?? { making: false },
    start: (...file: Parameters<typeof start>) => void start(...file),
  };
}

/** What a button says under it while its file is made, or when it is not. */
export function downloadStatus(
  { making, notice, refusal }: DownloadState,
  texts: DownloadTexts,
  waitTexts: WaitTexts,
): string | undefined {
  if (refusal) return texts[refusal];
  return making && notice !== undefined
    ? `${texts.busy} ${timeLeft(waitTexts, notice)}`
    : undefined;
}

/** The parts of the page around what is behind the link, rendered ahead by the server. */
export type SharedFrame = {
  /** Under what the link shows. */
  footer: ReactNode;
  /** The header and the footer of the site, for a link that shows nothing. */
  siteHeader: ReactNode;
  siteFooter: ReactNode;
};

/** The whole page of a link that is closed or never was: as any other missing page of the site, with texts of its own. */
export function MissingPage({
  frame,
  texts,
  home,
}: {
  frame: SharedFrame;
  texts: MessageTexts;
  home: string;
}) {
  return (
    <>
      {frame.siteHeader}
      <main className="flex-1">
        <NotFoundSheet {...texts.missing} button={texts.home} home={home} />
      </main>
      {frame.siteFooter}
    </>
  );
}

/** What is shown instead of what is behind the link. */
export function Message({
  state,
  notice,
  texts,
  signIn,
  home,
  onRetry,
}: {
  state: "loading" | Problem;
  notice: WaitNotice;
  texts: MessageTexts;
  signIn: string;
  home: string;
  onRetry: () => void;
}) {
  if (state === "loading") {
    return (
      <div
        role="status"
        className="m-auto max-w-xl px-4 py-24 text-center text-muted-foreground"
      >
        {notice === undefined ? (
          <p>{texts.loading}</p>
        ) : (
          <>
            <p className="text-lg">{texts.busy}</p>
            <p className="mt-3">{timeLeft(texts, notice)}</p>
          </>
        )}
      </div>
    );
  }
  const { title, text } = texts[state];
  return (
    <div className="m-auto flex max-w-xl flex-col items-center px-4 py-24 text-center">
      <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
      <p className="mt-4 text-lg text-muted-foreground">{text}</p>
      {state === "signIn" && (
        // The form comes back here (`sharedResumeOf` of the workplace). Not in the query: the code would get into logs
        <a
          href={`${signIn}#${location.pathname.replace(/\/+$/, "")}`}
          referrerPolicy="no-referrer"
          className={buttonClass("primary", "mt-8")}
        >
          {texts.signInButton}
        </a>
      )}
      {state !== "missing" && (
        // Also under "Sign in": a session that could not be renewed for a moment looks like none
        <button
          type="button"
          onClick={onRetry}
          className={buttonClass(
            state === "failed" ? "primary" : "outline",
            "mt-4 cursor-pointer",
          )}
        >
          {texts.retry}
        </button>
      )}
      {state === "missing" && (
        <Link href={home} className={buttonClass("primary", "mt-8")}>
          {texts.home}
        </Link>
      )}
    </div>
  );
}

/**
 * The document of a stranger, kept away from the session of the reader: never add `allow-same-origin`. It lays itself out
 * for the width of the frame and reports its height.
 */
export function DocumentFrame({
  html,
  title,
}: {
  html: string;
  title: string;
}) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [height, setHeight] = useState(PAGE_HEIGHT);

  // Before the browser paints: the document says its height only once
  useLayoutEffect(() => {
    const onMessage = ({ source, data }: MessageEvent) => {
      if (!source || source !== frame.current?.contentWindow) return;
      const message = data as { type?: unknown; height?: unknown } | null;
      if (
        message?.type === "cvkeeper:paginated" &&
        typeof message.height === "number"
      ) {
        setHeight(Math.ceil(message.height));
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  return (
    <iframe
      ref={frame}
      title={title}
      sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox"
      srcDoc={html}
      className="block w-full border-0"
      style={{ height }}
    />
  );
}
