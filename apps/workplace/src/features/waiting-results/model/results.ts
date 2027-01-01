import type { WaitingResultsService } from "@repo/api-client";

/** The page that picks a resume for a vacancy from the history of the person. */
export const PICK_ROUTE = "/experience/pick";

export type Results = Awaited<ReturnType<typeof WaitingResultsService.waitingResultsControllerFind>>;

export type LineState = "active" | "ready" | "failed";

/** One thing the user was promised to find later. */
export type Line = {
  /** The same while it goes on and when it is over. */
  key: string;
  kind: "import" | "tailoring" | "letter" | "tailorings" | "uploads" | "pick";
  state: LineState;
  /** Whose edits, or whose letter. */
  name?: string;
  count?: number;
  to: string;
  /** Goes with the address. */
  opens?: ReturnType<typeof askForImport>;
};

/** Edits of a person are named one by one up to so many. */
const NAMED_MAX = 3;

type Job = Results["tailorings"][number];

const stateOf = ({ status }: Pick<Job, "status">): LineState =>
  status === "DONE" ? "ready" : status === "FAILED" ? "failed" : "active";

/** The state of the address of the profiles that opens the reading of the PDF. */
const askForImport = () => ({ opensImport: true }) as const;

export const asksForImport = (state: unknown): boolean =>
  typeof state === "object" && state !== null && "opensImport" in state;

/** The state of several together: something ready is worth a look, whatever else goes on. */
const stateOfAll = (jobs: Job[]): LineState => {
  const states = jobs.map(stateOf);
  return states.includes("active") ? "active" : states.includes("ready") ? "ready" : "failed";
};

/**
 * What to show in the menu. `routes` are the pages of a company: its managers send one vacancy for many profiles
 * and see them together there.
 */
export function linesOf(results: Results, routes: { uploads: string; tailorMany?: string }): Line[] {
  const { import: file, pick, tailorings, letters, uploads } = results;
  const lines: Line[] = [];
  if (file) lines.push({ key: "import", kind: "import", state: stateOf(file), to: "/profiles", opens: askForImport() });
  if (pick) lines.push({ key: pick.id, kind: "pick", state: stateOf(pick), to: PICK_ROUTE });
  if (tailorings.length > 1 && routes.tailorMany) {
    lines.push({ key: "tailorings", kind: "tailorings", state: stateOfAll(tailorings), to: routes.tailorMany });
  } else {
    for (const job of tailorings.slice(0, NAMED_MAX)) {
      const { id, title, employee } = job.profile;
      lines.push({
        key: job.id,
        kind: "tailoring",
        state: stateOf(job),
        name: employee ?? title,
        to: `/profiles/${encodeURIComponent(id)}/tailor`,
      });
    }
  }
  for (const job of (letters ?? []).slice(0, NAMED_MAX)) {
    const { id, title, employee } = job.profile;
    const to = `/profiles/${encodeURIComponent(id)}/letter`;
    lines.push({ key: job.id, kind: "letter", state: stateOf(job), name: employee ?? title, to });
  }
  if (uploads && uploads.reading + uploads.ready + uploads.failed > 0) {
    const { reading, ready, failed } = uploads;
    const state = reading > 0 ? "active" : ready > 0 ? "ready" : "failed";
    lines.push({ key: "uploads", kind: "uploads", state, count: ready || failed, to: routes.uploads });
  }
  return lines;
}

/** What went on before and is over now, unless the user looks at it on its page. */
export const endedOf = (before: Line[], now: Line[], pathname: string): Line[] =>
  now.filter(
    ({ key, state, to }) =>
      state !== "active" && to !== pathname && before.some((line) => line.key === key && line.state === "active"),
  );
