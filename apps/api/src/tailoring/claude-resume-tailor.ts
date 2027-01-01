import Anthropic from '@anthropic-ai/sdk';
import { Logger } from '@nestjs/common';
import { tellingUnpaid } from '../language-model/unpaid';
import {
  checkLetter,
  type Letter,
  LETTER_PROMPT,
  LETTER_SCHEMA,
  type LetterAnswer,
  type LetterInput,
  letterText,
} from './letter';
import {
  checkPicking,
  type Picking,
  PICKING_PROMPT,
  PICKING_SCHEMA,
  type PickingAnswer,
  type PickingInput,
  pickingText,
} from './picking';
import {
  ResumeTailor,
  type Tailoring,
  TailoringError,
  type TailoringInput,
} from './resume-tailor';
import { checkAnswer } from './tailoring-checks';
import {
  requestText,
  TAILORING_PROMPT,
  TAILORING_SCHEMA,
  type TailoringAnswer,
} from './tailoring-schema';
import {
  checkWording,
  WORDING_PROMPT,
  WORDING_SCHEMA,
  type WordedAnswer,
  type WordingAnswer,
  type WordingInput,
  wordingText,
} from './wording';

/** Both calls together. */
const TAILOR_TIMEOUT_MS = 60_000;

/** A vacancy of 20,000 characters and a profile of about 15 pages. */
export const INPUT_TOKENS_MAX = 40_000;

const OUTPUT_TOKENS_MAX = 16_000;

type Question = {
  system: string;
  content: string;
  schema: Record<string, unknown>;
  effort: 'low' | 'medium';
};

/** Asks a Claude model for edits. Logs nothing of the profile or the vacancy. */
export class ClaudeResumeTailor extends ResumeTailor {
  private readonly logger = new Logger(ClaudeResumeTailor.name);

  constructor(
    private readonly client: Anthropic | undefined,
    private readonly model: Anthropic.Model = 'claude-sonnet-5-6',
  ) {
    super();
  }

  get enabled(): boolean {
    return this.client !== undefined;
  }

  tailor(input: TailoringInput): Promise<Tailoring> {
    return tellingUnpaid(() => this.ask(input));
  }

  word(input: WordingInput): Promise<WordedAnswer[]> {
    return tellingUnpaid(async () => {
      const answer = await this.answerTo<WordingAnswer>({
        system: WORDING_PROMPT,
        content: wordingText(input),
        schema: WORDING_SCHEMA,
        effort: 'low',
      });
      const texts = checkWording(answer, input);
      this.logger.log(`Worded ${texts.length} of ${input.answers.length}`);
      return texts;
    });
  }

  pick(input: PickingInput): Promise<Picking> {
    return tellingUnpaid(async () => {
      const answer = await this.answerTo<PickingAnswer>({
        system: PICKING_PROMPT,
        content: pickingText(input),
        schema: PICKING_SCHEMA,
        effort: 'medium',
      });
      if (!answer.isVacancy) throw new TailoringError('NOT_A_VACANCY');
      const { picking, dropped } = checkPicking(answer, input);
      this.logger.log(`Picked ${picking.picks.length}, dropped: ${dropped}`);
      return picking;
    });
  }

  write(input: LetterInput): Promise<Letter> {
    return tellingUnpaid(async () => {
      const answer = await this.answerTo<LetterAnswer>({
        system: LETTER_PROMPT,
        content: letterText(input),
        schema: LETTER_SCHEMA,
        effort: 'medium',
      });
      if (!answer.isVacancy) throw new TailoringError('NOT_A_VACANCY');
      const { letter, dropped } = checkLetter(answer, input);
      this.logger.log(`Wrote a letter, dropped: ${dropped.length} sentences`);
      return letter;
    });
  }

  private async ask(input: TailoringInput): Promise<Tailoring> {
    const answer = await this.answerTo<TailoringAnswer>({
      system: TAILORING_PROMPT,
      content: requestText(input),
      schema: TAILORING_SCHEMA,
      effort: 'medium',
    });
    if (!answer.isVacancy) throw new TailoringError('NOT_A_VACANCY');

    const { tailoring, dropped } = checkAnswer(answer, input);
    const reasons = dropped.map(({ reason }) => reason).join(', ') || 'none';
    this.logger.log(
      `Suggested ${tailoring.edits.length} edits, dropped: ${reasons}`,
    );
    return tailoring;
  }

  private async answerTo<Answer>({
    system,
    content,
    schema,
    effort,
  }: Question) {
    if (!this.client) throw new Error('No API key for the model');
    const { messages } = this.client;
    const options = {
      signal: AbortSignal.timeout(TAILOR_TIMEOUT_MS),
      maxRetries: 1,
    };
    const request = {
      model: this.model,
      system,
      messages: [{ role: 'user' as const, content }],
    };

    // Free, and stops a huge profile before it is paid for
    const { input_tokens } = await messages.countTokens(request, options);
    if (input_tokens > INPUT_TOKENS_MAX) throw new TailoringError('TOO_LONG');

    return this.parsed<Answer>(
      await messages.create(
        {
          ...request,
          max_tokens: OUTPUT_TOKENS_MAX,
          output_config: { effort, format: { type: 'json_schema', schema } },
        },
        options,
      ),
    );
  }

  private parsed<Answer>({ stop_reason, usage, content }: Anthropic.Message) {
    this.logger.log(
      `The model answered: ${stop_reason}, ${usage.input_tokens} tokens in, ${usage.output_tokens} out`,
    );
    if (stop_reason === 'max_tokens') throw new TailoringError('TOO_LONG');
    if (stop_reason === 'refusal') throw new TailoringError('REFUSED');
    // Such as `schema_enforcement_failed`: another try can succeed
    if (stop_reason !== 'end_turn')
      throw new Error(`The model stopped early: ${stop_reason}`);
    const text = content.find((block) => block.type === 'text')?.text ?? '';
    try {
      return JSON.parse(text) as Answer;
    } catch {
      // The error of the parser quotes the text, and errors are logged
      throw new Error('The answer of the model is no JSON');
    }
  }
}
