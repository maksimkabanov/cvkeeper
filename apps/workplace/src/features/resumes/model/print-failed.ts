/** Why the queue gave no PDF; `REFUSED`: trying again does not help. */
export type PrintFailure = "REFUSED" | "FAILED";

/** A print that ended without a PDF. The services have reported it. */
export class PrintFailedError extends Error {
  readonly problem: PrintFailure;

  constructor(problem: PrintFailure = "FAILED") {
    super(`The print ended without a PDF: ${problem}`);
    this.name = "PrintFailedError";
    this.problem = problem;
  }
}
