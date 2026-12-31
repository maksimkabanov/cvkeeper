import { statusOf } from "../../profile-data/api";
import { pdfProblemOf, type PdfProblem } from "../../profile-data/model/pdf-problem";
import { isResumeFile } from "../../profile-data/model/resume-files";

export type SendProblem = PdfProblem | { key: "type" } | { key: "full" };

export type Outgoing = {
  key: number;
  file: File;
  state: "waiting" | "sending" | "refused";
  problem?: SendProblem;
};

/** How many files are sent at a time. */
const AT_ONCE = 3;

/** Problems of the file itself: it would be refused again. */
const LASTING = ["type", "tooLarge", "WRONG_FORMAT", "OLD_WORD", "NOT_A_RESUME"];

/** Problems every other file for the model would have too; a JSON file is not read by one. */
const OF_ALL_RESUMES = ["limit", "attempts", "serviceLimit"];

export const canRetry = ({ problem }: Outgoing) => problem !== undefined && !LASTING.includes(problem.key);

export const isOnItsWay = ({ state }: Outgoing) => state !== "refused";

/** A "resume" is read by the model, JSON as it is. */
export function fileKind(file: Pick<File, "name" | "type">): "resume" | "json" | undefined {
  if (isResumeFile(file)) return "resume";
  if (file.type === "application/json" || /\.json$/i.test(file.name)) return "json";
  return undefined;
}

/** How many bytes a file of each kind may have; without `json` such files are not taken. */
type MaxBytes = { resume: number; json?: number };

/** Why a file is not worth sending. */
function problemOf(file: File, max: MaxBytes): SendProblem | undefined {
  const kind = fileKind(file);
  const maxBytes = kind && max[kind];
  if (maxBytes === undefined) return { key: "type" };
  return file.size > maxBytes ? { key: "tooLarge" } : undefined;
}

/**
 * Sends files one request each, a few at a time, so that a refused one does not stop the others. What is sent leaves
 * the list: the api has it from then on.
 */
export function createSender(options: {
  send: (file: File) => Promise<unknown>;
  /** `sent` counts the files the api has taken since the last time nothing was on its way. */
  onChange: (files: Outgoing[], sent: number) => void;
  /** The api has taken a file, or refused one. */
  onAnswer: () => void;
}) {
  let files: Outgoing[] = [];
  let sent = 0;
  let lastKey = 0;
  let stopped = false;

  const publish = (next: Outgoing[]) => {
    files = next;
    if (!stopped) options.onChange(files, sent);
  };
  const change = (concerns: (item: Outgoing) => boolean, state: Outgoing["state"], problem?: SendProblem) =>
    publish(files.map((item) => (concerns(item) ? { key: item.key, file: item.file, state, problem } : item)));

  const startCount = () => {
    if (!files.some(isOnItsWay)) sent = 0;
  };

  const sendOne = async ({ key, file }: Outgoing) => {
    change((item) => item.key === key, "sending");
    try {
      await options.send(file);
      sent += 1;
      publish(files.filter((item) => item.key !== key));
    } catch (error) {
      const problem: SendProblem = statusOf(error) === 409 ? { key: "full" } : pdfProblemOf(error);
      const others = (item: Outgoing) =>
        item.state === "waiting" &&
        (problem.key === "full" || (OF_ALL_RESUMES.includes(problem.key) && fileKind(item.file) === "resume"));
      change((item) => item.key === key || others(item), "refused", problem);
    }
    if (!stopped) options.onAnswer();
    pump();
  };

  const pump = () => {
    while (!stopped && files.filter(({ state }) => state === "sending").length < AT_ONCE) {
      const next = files.find(({ state }) => state === "waiting");
      if (!next) return;
      void sendOne(next);
    }
  };

  return {
    add(added: File[], max: MaxBytes) {
      startCount();
      publish([
        ...files,
        ...added.map((file): Outgoing => {
          const problem = problemOf(file, max);
          return { key: ++lastKey, file, state: problem ? "refused" : "waiting", problem };
        }),
      ]);
      pump();
    },
    retry() {
      startCount();
      change((item) => item.state === "refused" && canRetry(item), "waiting");
      pump();
    },
    dismiss(key: number) {
      publish(files.filter((item) => item.key !== key || item.state === "sending"));
    },
    /** Sends until the returned function is called: when the page is left, what is not on its way yet is not sent. */
    start() {
      stopped = false;
      pump();
      return () => {
        stopped = true;
      };
    },
  };
}
