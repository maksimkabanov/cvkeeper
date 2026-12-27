/** Why a file cannot become a profile, when the file itself is the reason. */
export type ResumeFileProblem =
  'WRONG_FORMAT' | 'OLD_WORD' | 'UNREADABLE' | 'TOO_LONG' | 'NOT_A_RESUME';

/** `FAILED`: the file was not to blame. */
export type ParseProblem = ResumeFileProblem | 'FAILED';

export class ResumeFileError extends Error {
  constructor(
    readonly problem: ResumeFileProblem,
    options?: ErrorOptions,
  ) {
    super(`Resume file refused: ${problem}`, options);
  }
}

/**
 * Reads a resume file into a JSON Resume document. Abstract, so the provider
 * of the model can be replaced.
 */
export abstract class ResumeExtractor {
  /** False when no model is set up: the feature is off. */
  abstract readonly enabled: boolean;

  /**
   * The document as written in a PDF or DOCX file: its values may break the rules of
   * `JsonResumeDto`. Throws `ResumeFileError` when the file is to blame and
   * `UnpaidModelError` when the model is not paid for.
   */
  abstract read(file: Buffer): Promise<Record<string, unknown>>;
}
