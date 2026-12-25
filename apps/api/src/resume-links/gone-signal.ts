import type { Response } from 'express';

/** Tells when the reader has left; also after the answer, when nobody listens any more. */
export function goneSignal(response: Response): AbortSignal {
  const gone = new AbortController();
  response.once('close', () => gone.abort());
  // The reader may have left while the guards ran
  if (response.destroyed) gone.abort();
  return gone.signal;
}
