import Anthropic from '@anthropic-ai/sdk';
import { Logger } from '@nestjs/common';
import {
  EXTRACTION_PROMPT,
  EXTRACTION_SCHEMA,
  withoutBlanks,
  withValidLinks,
} from './extraction-schema';
import { ResumeExtractor, ResumeFileError } from './resume-extractor';

const MODEL = 'claude-haiku-5-5';

/**
 * Both calls together. The gateway waits longer for this route
 * (`proxy_read_timeout`), and so does a deploy (`stop_grace_period`).
 */
export const READ_TIMEOUT_MS = 60_000;

/**
 * Stands for the length of the file: a page takes a few thousand tokens as
 * text and picture. Counting tokens is free and needs no PDF parser here,
 * which an unknown file could attack.
 */
export const INPUT_TOKENS_MAX = 60_000;

const OUTPUT_TOKENS_MAX = 16_000;

/** Reads the PDF with a Claude model. Nothing of the file is logged. */
export class ClaudeResumeExtractor extends ResumeExtractor {
  private readonly logger = new Logger(ClaudeResumeExtractor.name);

  constructor(private readonly client: Anthropic | undefined) {
    super();
  }

  get enabled(): boolean {
    return this.client !== undefined;
  }

  async read(pdf: Buffer): Promise<Record<string, unknown>> {
    if (!this.client) throw new Error('No API key for the model');
    const options = {
      signal: AbortSignal.timeout(READ_TIMEOUT_MS),
      maxRetries: 1,
    };
    const input = {
      model: MODEL,
      system: EXTRACTION_PROMPT,
      messages: [
        {
          role: 'user' as const,
          content: [
            {
              type: 'document' as const,
              source: {
                type: 'base64' as const,
                media_type: 'application/pdf' as const,
                data: pdf.toString('base64'),
              },
            },
            { type: 'text' as const, text: 'Convert this file.' },
          ],
        },
      ],
      output_config: {
        effort: 'low' as const,
        format: { type: 'json_schema' as const, schema: EXTRACTION_SCHEMA },
      },
    };

    let message: Anthropic.Message;
    try {
      const count = await this.client.messages.countTokens(input, options);
      if (count.input_tokens > INPUT_TOKENS_MAX) {
        throw new ResumeFileError('TOO_LONG');
      }
      message = await this.client.messages.create(
        { ...input, max_tokens: OUTPUT_TOKENS_MAX },
        options,
      );
    } catch (error) {
      // The request is always built the same, so only the file can be wrong
      if (error instanceof Anthropic.BadRequestError) {
        throw new ResumeFileError('UNREADABLE', { cause: error });
      }
      throw error;
    }

    const { stop_reason, usage } = message;
    this.logger.log(
      `Read a file: ${stop_reason}, ${usage.input_tokens} tokens in, ${usage.output_tokens} out`,
    );
    if (stop_reason === 'max_tokens') throw new ResumeFileError('TOO_LONG');
    if (stop_reason === 'refusal') throw new ResumeFileError('UNREADABLE');

    const answer = message.content.find((block) => block.type === 'text');
    const { isResume, resume } = JSON.parse(answer?.text ?? '') as {
      isResume: boolean;
      resume: unknown;
    };
    const content = withoutBlanks(resume) as
      Record<string, unknown> | undefined;
    if (!isResume || !content) throw new ResumeFileError('NOT_A_RESUME');
    return withValidLinks(content);
  }
}
