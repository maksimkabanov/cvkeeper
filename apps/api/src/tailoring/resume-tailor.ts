import type { ResumeLanguage } from '../resume-settings/resume-settings.dto';
import type { Letter, LetterInput } from './letter';
import type { Picking, PickingInput } from './picking';
import type { WordedAnswer, WordingInput } from './wording';

/** Why the texts of the user cannot be worked with. */
export type TailoringProblem = 'NOT_A_VACANCY' | 'TOO_LONG' | 'REFUSED';

export class TailoringError extends Error {
  constructor(readonly problem: TailoringProblem) {
    super(`Tailoring refused: ${problem}`);
  }
}

export type TailoringInput = {
  /** The JSON Resume document as it is stored. */
  profile: unknown;
  vacancy: string;
  /** What the user asks for: emphasis, tone, length. May be "". */
  wishes: string;
  /** The language of the interface, for `reason` and `notes`. */
  language: ResumeLanguage;
};

/** Skills one click adds to a group of the profile. */
export type CommonSkills = {
  /** A JSON Pointer to the keywords of a group of skills. */
  path: string;
  keywords: string[];
};

export type Requirement = {
  id: string;
  text: string;
  kind: 'MUST' | 'NICE';
  /** `HIDDEN`: the profile has it where a reader would not notice. */
  status: 'SHOWN' | 'HIDDEN' | 'MISSING';
  /** JSON Pointers into the profile; none when `MISSING`. */
  evidence: string[];
  /** What of a `MISSING` one anyone in the profession has: the person is asked. */
  common?: CommonSkills;
};

/** `ORDER` puts items of a list first, `HIDE` leaves out a bullet. */
export const EDIT_KINDS = ['REPLACE', 'ADD_KEYWORD', 'ORDER', 'HIDE'] as const;

/** An edit as the model writes it. */
export type ProposedEdit = {
  kind: (typeof EDIT_KINDS)[number];
  /** A JSON Pointer: the text to replace or leave out, or the list to change. */
  path: string;
  /** The new text, or the keyword; "" for `ORDER` and `HIDE`. */
  text: string;
  requirementIds: string[];
  /** For `ORDER` the items that go first, in their new order. */
  evidence: string[];
  reason: string;
};

/** An edit that passed the checks. */
export type Edit = ProposedEdit & {
  /** The text it replaces or leaves out; `null` for a list. */
  before: string | null;
};

export type Vacancy = {
  title: string;
  company: string;
  language: string;
  requirements: Requirement[];
};

export type Tailoring = { vacancy: Vacancy; edits: Edit[]; notes: string[] };

/**
 * Suggests edits that bring out in a profile what a vacancy asks for.
 * Abstract, so the provider of the model can be replaced.
 */
export abstract class ResumeTailor {
  /** False when no model is set up: the feature is off. */
  abstract readonly enabled: boolean;

  /**
   * Throws `TailoringError` when the texts of the user are to blame and
   * `UnpaidModelError` when the model is not paid for.
   */
  abstract tailor(input: TailoringInput): Promise<Tailoring>;

  /** Words what a person says about requirements; throws as `tailor` does. */
  abstract word(input: WordingInput): Promise<WordedAnswer[]>;

  /** Picks from a history what suits a vacancy; throws as `tailor` does. */
  abstract pick(input: PickingInput): Promise<Picking>;

  /** Writes a cover letter; throws as `tailor` does. */
  abstract write(input: LetterInput): Promise<Letter>;
}
