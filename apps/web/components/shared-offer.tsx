"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import type { SharedOffersService } from "@repo/api-client";
import type { Locale } from "@repo/i18n";
import {
  offerArchiveAddress,
  offerPdfAddress,
  openOfferResume,
  readOffer,
} from "@repo/api-client/shared-resume";
import type { WaitNotice } from "@repo/api-client/wait-notice";
import { ArrowLeft, Download, FileText, LoaderCircle } from "lucide-react";
import { buttonClass } from "./button-link";
import {
  asManager,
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
  type Waiting,
} from "./shared-page";

type Offer = Awaited<
  ReturnType<typeof SharedOffersService.sharedOffersControllerOffer>
>;
type Person = Offer["people"][number];

type Texts = MessageTexts & {
  draft: string;
  validUntil: string;
  contact: string;
  availableNow: string;
  availableFrom: string;
  allocation: string;
  open: string;
  resumeOf: string;
  back: string;
  pdf: DownloadTexts;
  archive: DownloadTexts;
};

type State = "loading" | Problem | Offer;

const codeOfAddress = () => /^\/o\/([^/]+)/.exec(location.pathname)?.[1] ?? "";

/** The person whose resume is open: after `#`, so "back" of the browser closes it. */
const useOpenPerson = () =>
  useSyncExternalStore(
    (onChange) => {
      window.addEventListener("hashchange", onChange);
      return () => window.removeEventListener("hashchange", onChange);
    },
    () => location.hash.slice(1),
    () => "",
  );

async function load(waiting: Waiting): Promise<State> {
  const read = () => readOffer<Offer>(codeOfAddress(), waiting);
  try {
    // The link of the workplace to a draft has `#draft`, an open resume its person
    return await (location.hash ? asManager(read) : read());
  } catch (error) {
    return problemOf(error) ?? "failed";
  }
}

type Downloads = ReturnType<typeof useDownloads>;

/** The page of an offer for the client of a company, and the resumes in it. */
export function SharedOffer({
  logo,
  frame,
  texts,
  locale,
  signIn,
  home,
}: {
  logo: ReactNode;
  frame: SharedFrame;
  texts: Texts;
  locale: Locale;
  signIn: string;
  home: string;
}) {
  const [state, setState] = useState<State>("loading");
  const [notice, setNotice] = useState<WaitNotice>();
  const [attempt, setAttempt] = useState(0);
  const openPerson = useOpenPerson();
  const scrolled = useRef(0);

  useEffect(() => {
    const left = new AbortController();
    void load({
      client,
      signal: left.signal,
      onNotice: setNotice,
    }).then((loaded) => {
      if (!left.signal.aborted) setState(loaded);
    });
    return () => left.abort();
  }, [attempt]);

  const retry = () => {
    setState("loading");
    setAttempt((count) => count + 1);
  };
  useReturn(retry);
  /** Only one person may be gone: the offer as it is now tells, and stays on the screen until then. */
  const onClosed = useCallback((problem: Problem) => {
    if (problem === "missing") setAttempt((count) => count + 1);
    else setState(problem);
  }, []);
  const downloads = useDownloads(onClosed);

  const offer = typeof state === "object" ? state : undefined;
  const person = offer?.people.find(({ id }) => id === openPerson);
  const open = person !== undefined;
  // The list stands again where the reader left it
  const wasOpen = useRef(false);
  useEffect(() => {
    if (open === wasOpen.current) return;
    wasOpen.current = open;
    window.scrollTo({ top: open ? 0 : scrolled.current, behavior: "instant" });
  }, [open]);

  if (state === "missing") {
    return <MissingPage frame={frame} texts={texts} home={home} />;
  }

  return (
    <>
      <header className="border-b border-border/70">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-3 px-4 sm:px-6">
          {logo}
        </div>
      </header>
      <main className="flex flex-1 flex-col">
        {!offer ? (
          <Message
            state={state as "loading" | Problem}
            notice={notice}
            texts={texts}
            signIn={signIn}
            home={home}
            onRetry={retry}
          />
        ) : person ? (
          <OpenResume
            key={person.id}
            person={person}
            texts={texts}
            signIn={signIn}
            home={home}
            draft={offer.draft}
            downloads={downloads}
            onClosed={onClosed}
          />
        ) : (
          <OfferView
            offer={offer}
            texts={texts}
            locale={locale}
            onOpen={() => (scrolled.current = window.scrollY)}
            downloads={downloads}
          />
        )}
      </main>
      {frame.footer}
    </>
  );
}

/** Only what the api has checked to be a web address gets here; one may lack the scheme. */
const siteAddress = (website: string) =>
  /^https?:\/\//i.test(website) ? website : `https://${website}`;

function OfferView({
  offer,
  texts,
  locale,
  onOpen,
  downloads,
}: {
  offer: Offer;
  texts: Texts;
  locale: Locale;
  onOpen: () => void;
  downloads: Downloads;
}) {
  const { company, contactName, contactEmail } = offer;
  const name = company.logo ? (
    // A `data:` URL of the company, nothing for the image service
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={company.logo}
      alt={company.name}
      className="max-h-14 max-w-56 object-contain"
    />
  ) : (
    <span className="text-lg font-semibold">{company.name}</span>
  );
  const until = new Intl.DateTimeFormat(locale, { dateStyle: "long" }).format(
    new Date(offer.expiresAt),
  );

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
      {offer.draft && (
        <p className="mb-8 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950">
          {texts.draft}
        </p>
      )}
      {company.website ? (
        <a
          href={siteAddress(company.website)}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-block rounded underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          {name}
        </a>
      ) : (
        name
      )}
      <h1 className="mt-6 text-3xl font-semibold tracking-tight break-words sm:text-4xl">
        {offer.title}
      </h1>
      {offer.intro && (
        <p className="mt-4 text-lg break-words whitespace-pre-line text-muted-foreground">
          {offer.intro}
        </p>
      )}
      <dl className="mt-6 flex flex-wrap gap-x-10 gap-y-3 text-sm">
        {(contactName || contactEmail) && (
          <div>
            <dt className="text-muted-foreground">{texts.contact}</dt>
            <dd className="mt-0.5 break-words">
              {contactName}
              {contactName && contactEmail && ", "}
              {contactEmail && (
                <a
                  href={`mailto:${contactEmail}`}
                  className="underline underline-offset-4"
                >
                  {contactEmail}
                </a>
              )}
            </dd>
          </div>
        )}
        <div>
          <dt className="text-muted-foreground">{texts.validUntil}</dt>
          <dd className="mt-0.5">{until}</dd>
        </div>
      </dl>
      {offer.people.length > 1 && (
        <DownloadButton
          className="mt-8"
          variant="primary"
          file="archive"
          draft={offer.draft}
          texts={texts}
          downloads={downloads}
        />
      )}
      <ul className="mt-8 flex flex-col gap-4">
        {offer.people.map((person) => (
          <li
            key={person.id}
            className="rounded-2xl border border-border bg-white p-5 sm:p-6"
          >
            <PersonCard
              person={person}
              texts={texts}
              locale={locale}
              onOpen={onOpen}
              draft={offer.draft}
              downloads={downloads}
            />
          </li>
        ))}
      </ul>
    </div>
  );
}

function PersonCard({
  person,
  texts,
  locale,
  onOpen,
  draft,
  downloads,
}: {
  person: Person;
  texts: Texts;
  locale: Locale;
  onOpen: () => void;
  draft: boolean;
  downloads: Downloads;
}) {
  const { id, name, role, summary, allocation, rate } = person;
  const facts = [
    availabilityOf(person, texts, locale),
    allocation && texts.allocation.replace("{percent}", String(allocation)),
    rate,
  ].filter((fact) => fact);
  const title = role || name;

  return (
    <>
      <h2 className="text-xl font-semibold tracking-tight break-words">
        {title}
      </h2>
      {role && name && (
        <p className="mt-1 break-words text-muted-foreground">{name}</p>
      )}
      {facts.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-2 text-sm">
          {facts.map((fact) => (
            <li key={fact} className="rounded-full bg-mist px-3 py-1">
              {fact}
            </li>
          ))}
        </ul>
      )}
      {summary && (
        <p className="mt-4 break-words whitespace-pre-line">{summary}</p>
      )}
      <div className="mt-5 flex flex-wrap items-start gap-3">
        <a
          href={`#${id}`}
          onClick={onOpen}
          aria-label={texts.resumeOf.replace(
            "{name}",
            [role, name].filter(Boolean).join(", "),
          )}
          className={buttonClass("primary", "h-10 rounded-lg px-4 text-sm")}
        >
          <FileText aria-hidden className="size-4" />
          {texts.open}
        </a>
        <DownloadButton
          small
          file={id}
          draft={draft}
          texts={texts}
          downloads={downloads}
        />
      </div>
    </>
  );
}

/** A day that has come means now. */
function availabilityOf(
  { availableFrom }: Person,
  texts: Texts,
  locale: Locale,
): string | undefined {
  if (!availableFrom) return undefined;
  const day = new Date(availableFrom);
  if (day <= new Date()) return texts.availableNow;
  const date = new Intl.DateTimeFormat(locale, {
    dateStyle: "long",
    // A day without a time, the same one everywhere
    timeZone: "UTC",
  }).format(day);
  return texts.availableFrom.replace("{date}", date);
}

function DownloadButton({
  small = false,
  variant = "outline",
  className,
  file,
  draft,
  texts,
  downloads,
}: {
  small?: boolean;
  variant?: "primary" | "outline";
  className?: string;
  /** All resumes, or the id of a person. */
  file: "archive" | (string & {});
  draft: boolean;
  texts: Texts;
  downloads: Downloads;
}) {
  const all = file === "archive";
  const state = downloads.of(file);
  const { making } = state;
  const ownTexts = all ? texts.archive : texts.pdf;
  const download = () =>
    downloads.start(file, (waiting) => {
      const make = () =>
        all
          ? offerArchiveAddress(codeOfAddress(), waiting)
          : offerPdfAddress(codeOfAddress(), file, waiting);
      return draft ? asManager(make) : make();
    });
  const Icon = making ? LoaderCircle : Download;
  return (
    <div className={className}>
      <button
        type="button"
        onClick={download}
        disabled={making}
        aria-busy={making}
        className={buttonClass(
          variant,
          `cursor-pointer disabled:cursor-default disabled:opacity-70 ${small ? "h-10 rounded-lg px-4 text-sm" : ""}`,
        )}
      >
        <Icon
          aria-hidden
          className={making ? "size-4 animate-spin" : "size-4"}
        />
        {ownTexts.download}
      </button>
      <p
        role="status"
        className="mt-2 max-w-md text-sm text-muted-foreground empty:hidden"
      >
        {downloadStatus(state, ownTexts, texts)}
      </p>
    </div>
  );
}

function OpenResume({
  person,
  texts,
  signIn,
  home,
  draft,
  downloads,
  onClosed,
}: {
  person: Person;
  texts: Texts;
  signIn: string;
  home: string;
  draft: boolean;
  downloads: Downloads;
  onClosed: (problem: Problem) => void;
}) {
  const [state, setState] = useState<"loading" | Problem | { html: string }>(
    "loading",
  );
  const [notice, setNotice] = useState<WaitNotice>();
  const [attempt, setAttempt] = useState(0);
  const { id, name, role } = person;
  const title = [role, name].filter(Boolean).join(", ");

  useEffect(() => {
    const left = new AbortController();
    const { signal } = left;
    const read = () =>
      openOfferResume(codeOfAddress(), id, {
        client,
        signal,
        onNotice: setNotice,
      });
    (draft ? asManager(read) : read()).then(
      (html) => {
        if (!signal.aborted) setState({ html });
      },
      (error: unknown) => {
        if (signal.aborted) return;
        const problem = problemOf(error);
        // Stays only when the person is still in the offer
        setState("failed");
        if (problem) onClosed(problem);
      },
    );
    return () => left.abort();
  }, [id, attempt, draft, onClosed]);

  return (
    <>
      <div className="sticky top-0 z-10 border-b border-border bg-white print:hidden">
        <div className="mx-auto flex max-w-6xl flex-wrap items-start justify-between gap-3 px-4 py-2 sm:px-6">
          <a
            href="#offer"
            className={buttonClass("outline", "h-10 rounded-lg px-4 text-sm")}
          >
            <ArrowLeft aria-hidden className="size-4" />
            {texts.back}
          </a>
          <DownloadButton
            small
            file={id}
            draft={draft}
            texts={texts}
            downloads={downloads}
          />
        </div>
      </div>
      {typeof state === "object" ? (
        <>
          <h1 className="sr-only">{title}</h1>
          <DocumentFrame html={state.html} title={title} />
        </>
      ) : (
        <Message
          state={state}
          notice={notice}
          texts={texts}
          signIn={signIn}
          home={home}
          onRetry={() => {
            setState("loading");
            setAttempt((count) => count + 1);
          }}
        />
      )}
    </>
  );
}
