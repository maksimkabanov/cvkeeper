"use client";

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import Link from "next/link";
import axios from "axios";
import { installRefreshOnUnauthorized } from "@repo/api-client/refresh-on-unauthorized";
import {
  openSharedResume,
  sharedPdfAddress,
} from "@repo/api-client/shared-resume";
import type { WaitNotice } from "@repo/api-client/wait-notice";
import { Download, LoaderCircle } from "lucide-react";
import { buttonClass } from "./button-link";

/** Height of one A4 page at 96 dpi: the frame's size until the page says its own. */
const PAGE_HEIGHT = 1123;

const client = axios.create();
// A resume for signed-in users answers 401 also when only the access token is over
installRefreshOnUnauthorized(client);

type Problem = "missing" | "signIn" | "failed";
type State = "loading" | Problem | { html: string };

const PROBLEM_OF_STATUS: Record<number, Problem> = {
  401: "signIn",
  404: "missing",
};

const statusOf = (error: unknown) =>
  axios.isAxiosError(error) ? error.response?.status : undefined;

/** The code of the link, which only the address of the page has. */
const codeOfAddress = () => /^\/r\/([^/]+)/.exec(location.pathname)?.[1];

async function load(
  signal: AbortSignal,
  onNotice: (notice: WaitNotice) => void,
): Promise<State> {
  const code = codeOfAddress();
  if (!code) return "missing";
  try {
    return { html: await openSharedResume(code, { client, signal, onNotice }) };
  } catch (error) {
    return PROBLEM_OF_STATUS[statusOf(error) ?? 0] ?? "failed";
  }
}

type Texts = Record<Problem, { title: string; text: string }> & {
  title: string;
  loading: string;
  busy: string;
  underMinute: string;
  minutes: string;
  retry: string;
  pdf: Record<"download" | "busy" | "limit" | "failed", string>;
  signInButton: string;
  home: string;
};

const timeLeft = (texts: Texts, minutes: number) =>
  minutes === 0
    ? texts.underMinute
    : texts.minutes.replace("{minutes}", String(minutes));

/**
 * The page under the address of a link. The header is part of it for the sake of its button, which is there once the
 * resume is; `logo` and `create` are still rendered ahead by the server.
 */
export function SharedResume({
  logo,
  create,
  texts,
  signIn,
  home,
}: {
  logo: ReactNode;
  create: ReactNode;
  texts: Texts;
  signIn: string;
  home: string;
}) {
  const [state, setState] = useState<State>("loading");
  const [notice, setNotice] = useState<WaitNotice>();
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const left = new AbortController();
    void load(left.signal, setNotice).then((loaded) => {
      if (!left.signal.aborted) setState(loaded);
    });
    return () => left.abort();
  }, [attempt]);

  const retry = () => {
    setState("loading");
    setAttempt((count) => count + 1);
  };

  useEffect(() => {
    // "Back" after signing in may bring this page as it was left
    const onShow = ({ persisted }: PageTransitionEvent) => {
      if (persisted) retry();
    };
    window.addEventListener("pageshow", onShow);
    return () => window.removeEventListener("pageshow", onShow);
  }, []);

  return (
    <>
      <header className="border-b border-border/70">
        <div className="relative mx-auto flex h-14 max-w-6xl items-center gap-3 px-4 sm:gap-5 sm:px-6">
          <div className="mr-auto">{logo}</div>
          {create}
          {typeof state === "object" && (
            <PdfButton texts={texts} onClosed={setState} />
          )}
        </div>
      </header>
      <main className="flex flex-1 flex-col">
        {typeof state === "object" ? (
          <Frame html={state.html} title={texts.title} />
        ) : (
          <Message
            state={state}
            notice={notice}
            texts={texts}
            signIn={signIn}
            home={home}
            onRetry={retry}
          />
        )}
      </main>
    </>
  );
}

/** What is shown instead of the resume. */
function Message({
  state,
  notice,
  texts,
  signIn,
  home,
  onRetry,
}: {
  state: "loading" | Problem;
  notice: WaitNotice;
  texts: Texts;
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
          href={`${signIn}#/r/${codeOfAddress()}`}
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

/** How long a refusal covers a part of the resume. */
const REFUSAL_SHOWN_MS = 8_000;

/**
 * Has the PDF made, which may take a while, and downloads it. What it tells
 * hangs under the header, so nothing on the page moves.
 */
function PdfButton({
  texts,
  onClosed,
}: {
  texts: Texts;
  /** The link was closed, or the session is over. */
  onClosed: (problem: Problem) => void;
}) {
  const [making, setMaking] = useState(false);
  const [notice, setNotice] = useState<WaitNotice>();
  const [refusal, setRefusal] = useState<"limit" | "failed">();
  const left = useRef<AbortController>(undefined);
  useEffect(() => () => left.current?.abort(), []);
  useEffect(() => {
    if (!refusal) return;
    const timer = setTimeout(() => setRefusal(undefined), REFUSAL_SHOWN_MS);
    return () => clearTimeout(timer);
  }, [refusal]);

  const download = async () => {
    const code = codeOfAddress();
    if (!code) return;
    const { signal } = (left.current = new AbortController());
    setMaking(true);
    setNotice(undefined);
    setRefusal(undefined);
    try {
      const address = await sharedPdfAddress(code, {
        client,
        signal,
        onNotice: setNotice,
      });
      // Its own address, as browsers inside apps ignore `blob:` downloads
      const link = document.createElement("a");
      link.href = address;
      link.download = "";
      link.click();
    } catch (error) {
      if (signal.aborted) return;
      const status = statusOf(error) ?? 0;
      const problem = PROBLEM_OF_STATUS[status];
      if (problem) onClosed(problem);
      else setRefusal(status === 403 ? "limit" : "failed");
    }
    setMaking(false);
  };

  const Icon = making ? LoaderCircle : Download;
  return (
    <>
      <button
        type="button"
        onClick={() => void download()}
        disabled={making}
        aria-busy={making}
        aria-label={texts.pdf.download}
        className={buttonClass(
          "outline",
          "h-9 cursor-pointer rounded-lg px-3 text-sm disabled:cursor-default disabled:opacity-70 print:hidden",
        )}
      >
        <Icon
          aria-hidden
          className={making ? "size-4 animate-spin" : "size-4"}
        />
        <span className="sm:hidden">PDF</span>
        <span className="hidden sm:inline">{texts.pdf.download}</span>
      </button>
      <p
        role="status"
        className="absolute top-full right-4 z-10 mt-2 w-72 rounded-xl border border-border bg-white p-4 text-sm shadow-lg empty:hidden sm:right-6"
      >
        {refusal && texts.pdf[refusal]}
        {making &&
          notice !== undefined &&
          `${texts.pdf.busy} ${timeLeft(texts, notice)}`}
      </p>
    </>
  );
}

/**
 * The document of a stranger, kept away from the session of the reader: never add `allow-same-origin`. It lays itself out
 * for the width of the frame and reports its height.
 */
function Frame({ html, title }: { html: string; title: string }) {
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
