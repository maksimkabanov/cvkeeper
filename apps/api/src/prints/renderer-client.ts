import {
  HttpStatus,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import { getRendererKey } from '@repo/common-auth';
import { reportError } from '@repo/error-reporting';

/** Longest wait for a page: it is made in milliseconds, a reader waits for it. */
const PAGE_TIMEOUT_MS = 10_000;

/**
 * Longest wait for a PDF: its turn in the renderer, where the two containers
 * of a deploy may meet, and the print itself (at most 20 s). Below the lease of
 * `PrintQueue` and the `stop_grace_period` of deploy/docker-compose.yml.
 */
const PRINT_TIMEOUT_MS = 45_000;

export type PrintedPdf = {
  pdf: Buffer;
  /** `Content-Disposition` with the name of the file. */
  disposition: string;
};

/** The renderer answered, but not with what it was asked for. */
export class RendererRefusal extends Error {
  constructor(readonly status: number) {
    super(`renderer answered ${status}`);
  }

  /**
   * Whether another try would end the same: the request is wrong. A 401 is
   * about our key and a 429 about the moment.
   */
  get final(): boolean {
    return (
      this.status < 500 &&
      this.status !== (HttpStatus.UNAUTHORIZED as number) &&
      this.status !== (HttpStatus.TOO_MANY_REQUESTS as number)
    );
  }
}

/** What the renderer makes a resume from. */
export type RenderRequest = {
  templateId: string;
  settings: unknown;
  data: object;
  /** The company that sends an anonymous resume. */
  brand?: object;
  /** Levels of the skills of the person, by all spellings of each. */
  skillLevels?: { names: string[]; level: number }[];
};

/** Where the renderer listens; required in production. */
export function readRendererInternalUrl(
  env: NodeJS.ProcessEnv = process.env,
): string {
  const url = env.RENDERER_INTERNAL_URL?.trim();
  if (url) return url.replace(/\/+$/, '');
  if (env.NODE_ENV === 'production') {
    throw new Error(
      'Environment variable RENDERER_INTERNAL_URL is required in production',
    );
  }
  return 'http://127.0.0.1:3004';
}

@Injectable()
export class RendererClient {
  private readonly rendererUrl = readRendererInternalUrl();
  private readonly key = getRendererKey();

  /** Prints a request as the queue stores it: JSON, which the renderer checks. */
  async print(request: Uint8Array): Promise<PrintedPdf> {
    return this.ask(
      'pdf',
      Buffer.from(request),
      PRINT_TIMEOUT_MS,
      async (response) => ({
        pdf: Buffer.from(await response.arrayBuffer()),
        disposition:
          response.headers.get('content-disposition') ?? 'attachment',
      }),
    );
  }

  /** The HTML page of a shared resume, for a reader `api` has let in. */
  async sharedPage(request: RenderRequest): Promise<string> {
    return this.ask(
      'shared',
      JSON.stringify(request),
      PAGE_TIMEOUT_MS,
      (response) => response.text(),
    );
  }

  /** The picture of a shared resume for link previews, a JPEG. */
  async card(request: RenderRequest): Promise<Buffer> {
    return this.ask(
      'card',
      JSON.stringify(request),
      PAGE_TIMEOUT_MS,
      async (response) => Buffer.from(await response.arrayBuffer()),
    );
  }

  private async ask<T>(
    route: 'pdf' | 'shared' | 'card',
    body: Buffer<ArrayBuffer> | string,
    timeout: number,
    read: (response: Response) => Promise<T>,
  ): Promise<T> {
    try {
      const response = await fetch(`${this.rendererUrl}/api/render/${route}`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.key}`,
          'Content-Type': 'application/json',
        },
        body,
        signal: AbortSignal.timeout(timeout),
      });
      if (!response.ok) {
        await response.body?.cancel();
        const refusal = new RendererRefusal(response.status);
        // The renderer reports its own 5xx with the cause
        if (response.status < 500) {
          reportError(refusal, { operation: 'ask-renderer' });
        }
        throw refusal;
      }
      return await read(response);
    } catch (error) {
      if (error instanceof RendererRefusal) throw error;
      reportError(error, { operation: 'ask-renderer' });
      throw new ServiceUnavailableException('The renderer did not answer', {
        cause: error,
      });
    }
  }
}
