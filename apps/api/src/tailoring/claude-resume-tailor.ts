import Anthropic from '@anthropic-ai/sdk';
import { Logger } from '@nestjs/common';
import { tellingUnpaid } from '../language-model/unpaid';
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

/** Both calls together. */
export const TAILOR_TIMEOUT_MS = 60_000;

/** A vacancy of 20,000 characters and a profile of about 15 pages. */
export const INPUT_TOKENS_MAX = 40_000;

const OUTPUT_TOKENS_MAX = 16_000;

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

  private async ask(input: TailoringInput): Promise<Tailoring> {
    if (!this.client) throw new Error('No API key for the model');
    const { messages } = this.client;
    const options = {
      signal: AbortSignal.timeout(TAILOR_TIMEOUT_MS),
      maxRetries: 1,
    };
    const request = {
      model: this.model,
      system: TAILORING_PROMPT,
      messages: [{ role: 'user' as const, content: requestText(input) }],
    };

    // Free, and stops a huge profile before it is paid for
    const { input_tokens } = await messages.countTokens(request, options);
    if (input_tokens > INPUT_TOKENS_MAX) throw new TailoringError('TOO_LONG');

    const answer = this.answerOf(
      await messages.create(
        {
          ...request,
          max_tokens: OUTPUT_TOKENS_MAX,
          output_config: {
            effort: 'medium',
            format: { type: 'json_schema', schema: TAILORING_SCHEMA },
          },
        },
        options,
      ),
    );
    if (!answer.isVacancy) throw new TailoringError('NOT_A_VACANCY');

    const { tailoring, dropped } = checkAnswer(answer, input);
    const reasons = dropped.map(({ reason }) => reason).join(', ') || 'none';
    this.logger.log(
      `Suggested ${tailoring.edits.length} edits, dropped: ${reasons}`,
    );
    return tailoring;
  }

  private answerOf({
    stop_reason,
    usage,
    content,
  }: Anthropic.Message): TailoringAnswer {
    this.logger.log(
      `Read a vacancy: ${stop_reason}, ${usage.input_tokens} tokens in, ${usage.output_tokens} out`,
    );
    if (stop_reason === 'max_tokens') throw new TailoringError('TOO_LONG');
    if (stop_reason === 'refusal') throw new TailoringError('REFUSED');
    // Such as `schema_enforcement_failed`: another try can succeed
    if (stop_reason !== 'end_turn')
      throw new Error(`The model stopped early: ${stop_reason}`);
    const text = content.find((block) => block.type === 'text')?.text ?? '';
    try {
      return JSON.parse(text) as TailoringAnswer;
    } catch {
      // The error of the parser quotes the text, and errors are logged
      throw new Error('The answer of the model is no JSON');
    }
  }
}
