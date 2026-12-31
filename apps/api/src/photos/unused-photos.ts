import {
  Injectable,
  Logger,
  OnApplicationBootstrap,
  OnModuleDestroy,
} from '@nestjs/common';
import { reportError } from '@repo/error-reporting';
import { DAY_MS } from '../durations';
import { Prisma } from '../generated/client';
import { PrismaService } from '../prisma.service';
import { PHOTO_PATH } from './photo-path';

/** An open editor may hold a photo it has not saved, or bring back one it took out. */
export const UNUSED_PHOTO_KEPT_MS = 7 * DAY_MS;

/** Every column that holds a document with `basics`. A new one must be added, or its photos are lost. */
const DOCUMENTS = [
  Prisma.sql`SELECT content AS doc FROM "ProfileData"`,
  Prisma.sql`SELECT content FROM "ProfileRevision"`,
  Prisma.sql`SELECT base FROM "ProfileRevision"`,
  Prisma.sql`SELECT content FROM "ProfileDraft"`,
  Prisma.sql`SELECT content FROM "OfferPerson"`,
];

/** Deletes photos that no document has named for a week, on start and then once a day. Two containers may both do it. */
@Injectable()
export class UnusedPhotos implements OnApplicationBootstrap, OnModuleDestroy {
  private readonly logger = new Logger(UnusedPhotos.name);
  private timer?: NodeJS.Timeout;

  constructor(private readonly prisma: PrismaService) {}

  onApplicationBootstrap() {
    void this.cleanUp();
    this.timer = setInterval(() => void this.cleanUp(), DAY_MS);
    this.timer.unref();
  }

  onModuleDestroy() {
    clearInterval(this.timer);
  }

  /** Never rejects: what is left goes with the next run. */
  async cleanUp(): Promise<void> {
    try {
      await this.deleteUnused();
    } catch (error) {
      this.logger.error('Could not delete unused photos', error);
      reportError(error, { operation: 'delete-unused-photos' });
    }
  }

  /**
   * First renews the time of all that are named, so that one taken out of an old
   * document has its week from now on. A save that names a photo changes its `usedAt` first (`assertPhoto`): this
   * then waits for the save, reads the new time and leaves the photo.
   */
  async deleteUnused(): Promise<number> {
    const now = new Date();
    const before = new Date(now.getTime() - UNUSED_PHOTO_KEPT_MS);
    const named = Prisma.sql`EXISTS (
      SELECT 1 FROM (${Prisma.join(DOCUMENTS, ' UNION ALL ')}) AS documents
      WHERE doc #>> '{basics,image}' = ${PHOTO_PATH} || "Photo".id)`;
    // One that is locked is being saved with a document, or renewed by the other container
    await this.prisma.$executeRaw`
      UPDATE "Photo" SET "usedAt" = ${now} WHERE id IN (
        SELECT id FROM "Photo" WHERE ${named} FOR UPDATE SKIP LOCKED)`;
    return this.prisma.$executeRaw`
      DELETE FROM "Photo" WHERE "usedAt" < ${before} AND NOT ${named}`;
  }
}
