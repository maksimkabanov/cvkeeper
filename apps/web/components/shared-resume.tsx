"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import axios from "axios";
import { installRefreshOnUnauthorized } from "@repo/api-client/refresh-on-unauthorized";
import { openSharedResume } from "@repo/api-client/shared-resume";
import type { WaitNotice } from "@repo/api-client/wait-notice";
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
    const status = axios.isAxiosError(error) ? error.response?.status : 0;
    return PROBLEM_OF_STATUS[status ?? 0] ?? "failed";
  }
}

type Texts = Record<Problem, { title: string; text: string }> & {
  title: string;
  loading: string;
  busy: string;
  underMinute: string;
  minutes: string;
  retry: string;
  signInButton: string;
  home: string;
};

export function SharedResume({
  texts,
  signIn,
  home,
}: {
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
            <p className="mt-3">
              {notice === 0
                ? texts.underMinute
                : texts.minutes.replace("{minutes}", String(notice))}
            </p>
          </>
        )}
      </div>
    );
  }
  if (typeof state === "object") {
    return <Frame html={state.html} title={texts.title} />;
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
          onClick={retry}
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
