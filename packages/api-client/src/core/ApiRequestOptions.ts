export type ApiRequestOptions = {
  readonly method: 'GET' | 'PUT' | 'POST' | 'DELETE' | 'PATCH';
  readonly url: string;
  readonly path?: Record<string, unknown>;
  readonly query?: Record<string, unknown>;
  readonly body?: unknown;
  readonly mediaType?: string;
  /** What the api says of its refusals, by status. */
  readonly errors?: Record<number, string>;
  /** Stops the request when nobody needs the answer any more. */
  readonly signal?: AbortSignal;
};
