import Anthropic from '@anthropic-ai/sdk';
import { Logger } from '@nestjs/common';
import { isUnpaid, tellingUnpaid } from '../language-model/unpaid';
import {
  EXTRACTION_PARTS,
  EXTRACTION_PROMPT,
  withoutBlanks,
  withValidLinks,
} from './extraction-schema';
import { withLinksOfFile } from './file-links';
import { ResumeExtractor, ResumeFileError } from './resume-extractor';

const MODEL = 'claude-haiku-5-5';

/**
 * All calls together. The lease of a job (`LEASE_SECONDS`) is longer, and so is
 * the time a deploy gives the old container (`stop_grace_period`).
 */
export const READ_TIMEOUT_MS = 60_000;

/**
 * Stands for the length of the file: a full page takes about 3,000 tokens
 * as text and picture, so this is about 10 pages. Counting tokens is free and needs no PDF parser here,
 * which an unknown file could attack.
 */
export const INPUT_TOKENS_MAX = 30_000;

/** As much as the model writes within the timeout. */
const OUTPUT_TOKENS_MAX = 20_000;

/** Reads the PDF with a Claude model. Nothing of the file is logged. */
export class ClaudeResumeExtractor extends ResumeExtractor {
  private readonly logger = new Logger(ClaudeResumeExtractor.name);

  constructor(private readonly client: Anthropic | undefined) {
    super();
  }

  get enabled(): boolean {
    return this.client !== undefined;
  }

  read(pdf: Buffer): Promise<Record<string, unknown>> {
    return tellingUnpaid(() => this.ask(pdf));
  }

  private async ask(pdf: Buffer): Promise<Record<string, unknown>> {
    if (!this.client) throw new Error('No API key for the model');
    const { messages } = this.client;
    const options = {
      signal: AbortSignal.timeout(READ_TIMEOUT_MS),
      maxRetries: 1,
    };
    const file: Anthropic.DocumentBlockParam = {
      type: 'document',
      source: {
        type: 'base64',
        media_type: 'application/pdf',
        data: pdf.toString('base64'),
      },
    };
    const ask = (request: string) => ({
      model: MODEL,
      system: EXTRACTION_PROMPT,
      messages: [
        {
          role: 'user' as const,
          content: [file, { type: 'text' as const, text: request }],
        },
      ],
    });

    await this.checkFile(messages, ask(EXTRACTION_PARTS[0].request), options);
    const answers = await Promise.all(
      EXTRACTION_PARTS.map(async ({ request, schema }) =>
        this.sectionsOf(
          await messages.create(
            {
              ...ask(request),
              max_tokens: OUTPUT_TOKENS_MAX,
              output_config: {
                effort: 'low',
                format: { type: 'json_schema', schema },
              },
            },
            options,
          ),
        ),
      ),
    );

    const content = withoutBlanks(
      Object.assign({}, ...answers.map(({ resume }) => resume)),
    ) as Record<string, unknown> | undefined;
    // The first part holds the person and their jobs: it can tell
    if (!answers[0].isResume || !content) {
      throw new ResumeFileError('NOT_A_RESUME');
    }
    return withLinksOfFile(withValidLinks(content), pdf);
  }

  /** Refuses a file the API cannot open, or a long one, before paying. */
  private async checkFile(
    messages: Anthropic['messages'],
    input: Anthropic.MessageCountTokensParams,
    options: Anthropic.RequestOptions,
  ): Promise<void> {
    try {
      const { input_tokens } = await messages.countTokens(input, options);
      if (input_tokens > INPUT_TOKENS_MAX)
        throw new ResumeFileError('TOO_LONG');
    } catch (error) {
      // Nothing but the file differs from one request to another
      if (error instanceof Anthropic.BadRequestError && !isUnpaid(error)) {
        throw new ResumeFileError('UNREADABLE', { cause: error });
      }
      throw error;
    }
  }

  private sectionsOf({ stop_reason, usage, content }: Anthropic.Message) {
    this.logger.log(
      `Read a part of a file: ${stop_reason}, ${usage.input_tokens} tokens in, ${usage.output_tokens} out`,
    );
    if (stop_reason === 'max_tokens') throw new ResumeFileError('TOO_LONG');
    if (stop_reason === 'refusal') throw new ResumeFileError('UNREADABLE');
    const text = content.find((block) => block.type === 'text')?.text ?? '';
    return JSON.parse(text) as {
      isResume: boolean;
      resume: Record<string, unknown>;
    };
  }
}
