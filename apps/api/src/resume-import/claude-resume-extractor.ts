import Anthropic from '@anthropic-ai/sdk';
import { Logger } from '@nestjs/common';
import { isUnpaid, tellingUnpaid } from '../language-model/unpaid';
import { docxText } from './docx/docx-text';
import { TooLongError } from './docx/too-long';
import {
  DOCX_NOTE,
  EXTRACTION_PARTS,
  EXTRACTION_PROMPT,
  withoutBlanks,
  withValidLinks,
} from './extraction-schema';
import { withLinksOfFile } from './file-links';
import { ResumeExtractor, ResumeFileError } from './resume-extractor';
import { kindOf } from './resume-file';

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

/** Reads the file with a Claude model. Nothing of the file is logged. */
export class ClaudeResumeExtractor extends ResumeExtractor {
  private readonly logger = new Logger(ClaudeResumeExtractor.name);

  constructor(private readonly client: Anthropic | undefined) {
    super();
  }

  get enabled(): boolean {
    return this.client !== undefined;
  }

  read(file: Buffer): Promise<Record<string, unknown>> {
    return tellingUnpaid(() => this.ask(file));
  }

  private async ask(file: Buffer): Promise<Record<string, unknown>> {
    if (!this.client) throw new Error('No API key for the model');
    const { messages } = this.client;
    const options = {
      signal: AbortSignal.timeout(READ_TIMEOUT_MS),
      maxRetries: 1,
    };
    const isWord = kindOf(file) === 'docx';
    const document: Anthropic.DocumentBlockParam = {
      type: 'document',
      source: isWord
        ? { type: 'text', media_type: 'text/plain', data: textOfWord(file) }
        : {
            type: 'base64',
            media_type: 'application/pdf',
            data: file.toString('base64'),
          },
    };
    const ask = (request: string) => ({
      model: MODEL,
      system: isWord
        ? `${EXTRACTION_PROMPT}\n\n${DOCX_NOTE}`
        : EXTRACTION_PROMPT,
      messages: [
        {
          role: 'user' as const,
          content: [document, { type: 'text' as const, text: request }],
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
    const resume = withValidLinks(content);
    return isWord ? resume : withLinksOfFile(resume, file);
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

/** The errors are not passed on: they may quote the file, and are logged. */
function textOfWord(file: Buffer): string {
  let text: string;
  try {
    text = docxText(file);
  } catch (error) {
    throw new ResumeFileError(
      error instanceof TooLongError ? 'TOO_LONG' : 'UNREADABLE',
    );
  }
  // Nothing but pictures, such as a scan
  if (!text) throw new ResumeFileError('NOT_A_RESUME');
  return text;
}
