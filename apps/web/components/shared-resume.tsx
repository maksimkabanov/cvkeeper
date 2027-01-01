"use client";

import { useEffect, useState, type ReactNode } from "react";
import {
  openSharedResume,
  sharedPdfAddress,
} from "@repo/api-client/shared-resume";
import { sharedKeyOf } from "@repo/api-client/shared-resume-ahead";
import type { WaitNotice } from "@repo/api-client/wait-notice";
import { Download, LoaderCircle } from "lucide-react";
import { buttonClass } from "./button-link";
import {
  client,
  DocumentFrame,
  downloadStatus,
  type DownloadTexts,
  Message,
  type MessageTexts,
  MissingPage,
  type Problem,
  problemOf,
  type SharedFrame,
  useDownloads,
  useReturn,
} from "./shared-page";

type State = "loading" | Problem | { html: string };

/** The code of the link or its name, which only the address of the page has. */
const codeOfAddress = () => sharedKeyOf(location.pathname);

async function load(
  signal: AbortSignal,
  onNotice: (notice: WaitNotice) => void,
): Promise<State> {
  const code = codeOfAddress();
  if (!code) return "missing";
  try {
    return { html: await openSharedResume(code, { client, signal, onNotice }) };
  } catch (error) {
    return problemOf(error) ?? "failed";
  }
}

type Texts = MessageTexts & { title: string; pdf: DownloadTexts };

/**
 * The page under the address of a link. The header is part of it for the sake of its button, which is there once the
 * resume is; `logo` and `create` are still rendered ahead by the server.
 */
export function SharedResume({
  logo,
  frame,
  create,
  texts,
  signIn,
  home,
}: {
  logo: ReactNode;
  frame: SharedFrame;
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

  useReturn(retry);

  if (state === "missing") {
    return <MissingPage frame={frame} texts={texts} home={home} />;
  }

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
          <DocumentFrame html={state.html} title={texts.title} />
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
      {frame.footer}
    </>
  );
}

/** What it tells hangs under the header, so nothing on the page moves. */
function PdfButton({
  texts,
  onClosed,
}: {
  texts: Texts;
  onClosed: (problem: Problem) => void;
}) {
  const downloads = useDownloads(onClosed);
  const state = downloads.of("pdf");
  const { making } = state;

  const Icon = making ? LoaderCircle : Download;
  return (
    <>
      <button
        type="button"
        onClick={() =>
          downloads.start("pdf", (waiting) =>
            sharedPdfAddress(codeOfAddress() ?? "", waiting),
          )
        }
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
        {downloadStatus(state, texts.pdf, texts)}
      </p>
    </>
  );
}
