/** What a report may say about an error; nothing else leaves the service. */
export type ErrorFacts = {
  type: string;
  message: string;
  /** Codes of the error and its causes, such as `P2002` or `ECONNREFUSED`. */
  codes: string[];
  /** Innermost call last, as Sentry wants them. */
  frames: StackFrame[];
};

export type StackFrame = {
  filename: string;
  /** The address Sentry looks for a source map of, when there is one. */
  abs_path?: string;
  function: string;
  lineno: number;
  colno: number;
  in_app: boolean;
};

/** Shown instead of a message that is not known to be safe. */
export const HIDDEN_MESSAGE = "(message hidden, see the service log)";

const MAX_CAUSES = 4;
export const MAX_FRAMES = 50;

/**
 * Messages that cannot quote what a user wrote. Any other message may: Prisma
 * prints the query's arguments, `JSON.parse` the text, SMTP the recipient.
 * Add a pattern only when every part it matches is ours.
 */
const SAFE_MESSAGES = [
  /^Cannot (read|set) properties of (undefined|null) \((reading|setting) '[\w$]{1,60}'\)$/,
  /^[\w$.]{1,80} is not (a function|a constructor|defined)$/,
  /^Maximum call stack size exceeded$/,
  /^Invalid time value$/,
  /^fetch failed$/,
  /^(api|renderer) answered \d{3}$/,
  /^api did not answer$/,
  /^Printing took too long, try again$/,
  /^Too many documents are being printed, try again shortly$/,
  /^The operation was aborted due to timeout$/,
  /^Gave up prints nobody finished$/,
  /^The language model is out of credit or over its limit$/,
  /^Less than \d{1,2}% of the disk is free$/,
  /^Chromium (exited|does not answer)$/,
  // The same mistakes as Firefox and Safari word them
  /^[\w$.]{1,80} is (undefined|null)$/,
  /^can't access property "[\w$]{1,60}", [\w$.]{1,80} is (undefined|null)$/,
  /^(undefined|null) is not an object \(evaluating '[\w$.]{1,120}'\)$/,
  /^Cannot destructure property '[\w$]{1,60}' of '[\w$.]{1,80}' as it is (undefined|null)\.$/,
  // React's production errors without their arguments, which the workplace cuts off
  /^Minified React error #\d{1,4}$/,
  // A file of the workplace that did not load, as Chromium, Firefox and Safari word it
  /^(Failed to fetch|error loading) dynamically imported module: https?:\/\/[\w.:-]{1,100}\/[\w/.-]{1,200}$/,
  /^Importing a module script failed\.$/,
  // The same for a file of `web`, without what Next.js says after its name
  /^Failed to load chunk \/_next\/static\/[\w/.~-]{1,200}$/,
  // What a Content-Security-Policy blocked. The site of a script only: others may come from a resume
  /^[a-z-]{1,30} blocked (inline|eval|wasm-eval|data|blob|an address)$/,
  /^script-src(-elem|-attr)? blocked [\w.-]{1,100}$/,
];

/** The message itself if it cannot quote a user, otherwise `HIDDEN_MESSAGE`. */
export function safeMessage(message: string): string {
  return SAFE_MESSAGES.some((safe) => safe.test(message))
    ? message
    : HIDDEN_MESSAGE;
}

export function describeError(error: unknown): ErrorFacts {
  if (!(error instanceof Error)) {
    return {
      type: "NonError",
      message: HIDDEN_MESSAGE,
      codes: [],
      frames: [],
    };
  }
  return {
    type: /^\w{1,60}$/.test(error.name) ? error.name : "Error",
    message: safeMessage(error.message),
    codes: codesOf(error),
    frames: framesOf(error),
  };
}

function codesOf(error: Error): string[] {
  const codes: string[] = [];
  let current: unknown = error;
  for (let i = 0; i < MAX_CAUSES && current instanceof Error; i += 1) {
    const { code } = current as { code?: unknown };
    if (
      (typeof code === "string" || typeof code === "number") &&
      /^\w{1,40}$/.test(String(code))
    ) {
      codes.push(String(code));
    }
    current = current.cause;
  }
  return codes;
}

function framesOf(error: Error): StackFrame[] {
  const { stack = "", message } = error;
  // The stack starts with the message, which may have lines that look like calls.
  const start = message ? stack.indexOf(message) : -1;
  const calls = start < 0 ? stack : stack.slice(start + message.length);
  return calls
    .split("\n")
    .map(frameOf)
    .filter((frame) => frame !== undefined)
    .slice(0, MAX_FRAMES)
    .reverse();
}

/**
 * Reads `    at PrintService.print (/app/dist/print.service.js:40:11)`. Files of
 * Next.js may have parentheses in their names, such as `_(site)_about.js`.
 */
function frameOf(line: string): StackFrame | undefined {
  const match =
    /^\s+at (?:([\w$.<>[\] #]{1,120}) \()?((?:node:|file:\/\/|\/)\S+):(\d+):(\d+)\)?$/.exec(
      line,
    );
  if (!match) return undefined;
  const [, name, filename = "", lineno, colno] = match;
  return {
    filename,
    function: name ?? "<anonymous>",
    lineno: Number(lineno),
    colno: Number(colno),
    in_app:
      !filename.startsWith("node:") && !filename.includes("/node_modules/"),
  };
}
