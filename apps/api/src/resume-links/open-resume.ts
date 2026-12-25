import type { Prisma } from '../generated/client';
import type { RenderRequest } from '../prints/renderer-client';

/**
 * A resume a reader may see now: behind a link of its own (`OpenLinks`) or in an
 * offer (`OpenOffers`). Ask for it anew on every request and after every wait.
 */
export type OpenResume = {
  id: string;
  /** Whose limits and files its PDFs count to. */
  ownerId: string;
  /** Names the resume and its version: pages and PDFs are kept by it. */
  page: string;
  /** The row its tickets and prints are deleted with. */
  of: { linkId: string } | { offerPersonId: string };
  /**
   * Refuses (`LinkChanged`) when it is closed or has another version by now, and
   * keeps it from being deleted until the transaction ends.
   */
  lock: (tx: Prisma.TransactionClient) => Promise<void>;
  /**
   * What the renderer needs for exactly this version, never for a later one
   * (`LinkChanged`), without what readers must not get.
   */
  request: () => Promise<RenderRequest>;
};

/** It was changed or closed after its access was checked. */
export class LinkChanged extends Error {}
