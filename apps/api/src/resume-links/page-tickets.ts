import { Injectable } from '@nestjs/common';
import { Prisma } from '../generated/client';
import { PrismaService } from '../prisma.service';

/** Longer than making a page may take (`PAGE_TIMEOUT_MS` of the renderer client). */
const LEASE_SECONDS = 20;

export type Ticket = {
  id: string;
  /** One of the two: what the page is of. */
  linkId?: string;
  offerPersonId?: string;
  /** The version of the page the reader waits for. */
  page: string;
};

/**
 * The line of readers in the database, so a place in it survives a reload of
 * the page and a restart of `api`, and the two containers of a deploy share it.
 */
@Injectable()
export class PageTickets {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Takes a place at the end, or goes on with the one the ticket has. Tells
   * which of the two; undefined when the link is gone.
   */
  async enter(
    { id, linkId, offerPersonId, page }: Ticket,
    request: string,
    keptMs: number,
  ): Promise<'new' | 'known' | undefined> {
    const now = new Date();
    const keptUntil = new Date(now.getTime() + keptMs);
    // Here and not on a timer: tickets nobody uses matter only to those who wait
    await this.prisma.pageTicket.deleteMany({
      where: {
        keptUntil: { lte: now },
        OR: [{ lockedUntil: null }, { lockedUntil: { lt: now } }],
      },
    });
    try {
      const { createdAt } = await this.prisma.pageTicket.upsert({
        where: { id },
        create: {
          id,
          linkId,
          offerPersonId,
          page,
          request,
          createdAt: now,
          keptUntil,
        },
        update: { page, request, keptUntil },
        select: { createdAt: true },
      });
      return createdAt.getTime() === now.getTime() ? 'new' : 'known';
    } catch (error) {
      const linkGone =
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2003';
      if (linkGone) return undefined;
      throw error;
    }
  }

  /**
   * Gives the turn to the first of `ids` when fewer than `atOnce` pages are
   * being made, in all containers. A page that is being made is not made twice.
   */
  async claim(ids: string[], atOnce: number): Promise<string | undefined> {
    return this.prisma.$transaction(async (tx) => {
      // Two claims at once would both take the last turn
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended('page-tickets', 0))`;
      const [ticket] = await tx.$queryRaw<{ id: string }[]>`
        UPDATE "PageTicket"
        SET "lockedUntil" = (now() AT TIME ZONE 'UTC')
          + ${LEASE_SECONDS}::int * interval '1 second'
        WHERE "id" = (
          SELECT "next"."id" FROM "PageTicket" "next"
          WHERE "next"."id" = ANY(${ids}::text[])
            AND ("next"."lockedUntil" IS NULL
              OR "next"."lockedUntil" < (now() AT TIME ZONE 'UTC'))
            AND NOT EXISTS (
              SELECT 1 FROM "PageTicket" "made"
              WHERE "made"."page" = "next"."page"
                AND "made"."lockedUntil" >= (now() AT TIME ZONE 'UTC')
            )
            AND (
              SELECT count(*) FROM "PageTicket" "made"
              WHERE "made"."lockedUntil" >= (now() AT TIME ZONE 'UTC')
            ) < ${atOnce}::int
          ORDER BY "next"."createdAt", "next"."id"
          LIMIT 1
        )
        RETURNING "id"`;
      return ticket?.id;
    });
  }

  /** Those of `ids` that have no place any more, as their link was closed. */
  async missing(ids: string[]): Promise<string[]> {
    const found = await this.prisma.pageTicket.findMany({
      where: { id: { in: ids } },
      select: { id: true },
    });
    const present = new Set(found.map(({ id }) => id));
    return ids.filter((id) => !present.has(id));
  }

  /** Keeps the place for `keptMs` more, unless a later request has it. */
  async leave(id: string, request: string, keptMs: number): Promise<void> {
    await this.prisma.pageTicket.updateMany({
      where: { id, request },
      data: { keptUntil: new Date(Date.now() + keptMs) },
    });
  }

  /** Gives back a turn that was just claimed. */
  async giveBack(id: string): Promise<void> {
    await this.prisma.pageTicket.updateMany({
      where: { id },
      data: { lockedUntil: null },
    });
  }

  async remove(id: string): Promise<void> {
    await this.prisma.pageTicket.deleteMany({ where: { id } });
  }

  /** Different pages that are made before the one of this ticket. */
  async pagesAhead(id: string): Promise<number> {
    const [{ pages }] = await this.prisma.$queryRaw<{ pages: number }[]>`
      SELECT count(DISTINCT "other"."page")::int AS "pages"
      FROM "PageTicket" "mine"
      JOIN "PageTicket" "other"
        ON "other"."page" <> "mine"."page"
        AND "other"."keptUntil" >= (now() AT TIME ZONE 'UTC')
        AND ("other"."lockedUntil" >= (now() AT TIME ZONE 'UTC')
          OR ("other"."createdAt", "other"."id") < ("mine"."createdAt", "mine"."id"))
      WHERE "mine"."id" = ${id}`;
    return pages;
  }
}
