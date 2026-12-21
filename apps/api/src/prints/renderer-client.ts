import {
  HttpException,
  HttpStatus,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import { reportError } from '@repo/error-reporting';

/**
 * Longest wait for a PDF: its turn in the renderer's queue and the print
 * itself (at most 20 s). Below the 60 s the gateway waits for the api.
 */
const PRINT_TIMEOUT_MS = 30_000;

export type PrintedPdf = {
  pdf: Buffer;
  /** `Content-Disposition` with the name of the file. */
  disposition: string;
};

/** The renderer refused or failed; its status and body go to the client. */
export class RendererRefusal extends HttpException {
  constructor(
    status: number,
    body: Record<string, unknown>,
    /** `Retry-After` of the renderer, in seconds. */
    readonly retryAfter?: string,
  ) {
    super(body, status);
  }
}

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

  /**
   * Prints a resume in the name of the user: the renderer checks their token
   * and the request itself, and shares its places among users.
   */
  async print(accessToken: string, request: unknown): Promise<PrintedPdf> {
    try {
      const response = await fetch(`${this.rendererUrl}/api/render/pdf`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(request),
        signal: AbortSignal.timeout(PRINT_TIMEOUT_MS),
      });
      if (!response.ok) {
        reportRefusal(response.status);
        throw await refusalOf(response);
      }
      return {
        pdf: Buffer.from(await response.arrayBuffer()),
        disposition:
          response.headers.get('content-disposition') ?? 'attachment',
      };
    } catch (error) {
      if (error instanceof RendererRefusal) throw error;
      // No answer: a 503 is not reported by itself
      reportError(error, { operation: 'ask-renderer' });
      throw new ServiceUnavailableException(
        'The document could not be printed, try again shortly',
      );
    }
  }
}

/**
 * A refused print is a mistake of ours: the workplace sends what the renderer
 * takes. Not reported are 429, an answer on purpose, and 5xx, which the
 * renderer reports itself with its cause.
 */
function reportRefusal(status: number): void {
  if (status === (HttpStatus.TOO_MANY_REQUESTS as number) || status >= 500) {
    return;
  }
  reportError(new Error(`renderer answered ${status}`), {
    operation: 'ask-renderer',
  });
}

async function refusalOf(response: Response): Promise<RendererRefusal> {
  const body = (await response.json().catch(() => undefined)) as unknown;
  return new RendererRefusal(
    response.status,
    typeof body === 'object' && body !== null
      ? (body as Record<string, unknown>)
      : { statusCode: response.status, message: 'Printing failed' },
    response.headers.get('retry-after') ?? undefined,
  );
}
