import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import type { SiteEvent, VisitSource } from './site-events';

/** Midnight in UTC, as a column of type DATE is read and written. */
export const dayOf = (time: Date) =>
  new Date(
    Date.UTC(time.getUTCFullYear(), time.getUTCMonth(), time.getUTCDate()),
  );

@Injectable()
export class SiteCountsService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * One more of an event today. The first of the day adds the row, empty and
   * skipped when a parallel request was faster, so none is lost.
   */
  async add(event: SiteEvent, source: VisitSource | '' = ''): Promise<void> {
    const key = { day: dayOf(new Date()), event, source };
    const addOne = () =>
      this.prisma.siteCount.updateMany({
        where: key,
        data: { count: { increment: 1 } },
      });
    if ((await addOne()).count > 0) return;
    await this.prisma.siteCount.createMany({
      data: [key],
      skipDuplicates: true,
    });
    await addOne();
  }
}
