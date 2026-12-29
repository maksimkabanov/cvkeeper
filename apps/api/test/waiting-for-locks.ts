import type { PrismaService } from '../src/prisma.service';

const LOOK_AGAIN_MS = 10;
const GIVE_UP_MS = 10_000;

/** How many transactions of the database wait for a lock. The e2e tests run one file at a time, so they are of the test. */
export async function waitingForLocks(prisma: PrismaService): Promise<number> {
  const [{ waiting }] = await prisma.$queryRaw<{ waiting: number }[]>`
    SELECT count(*)::int AS waiting FROM pg_stat_activity
    WHERE datname = current_database() AND wait_event_type = 'Lock'`;
  return waiting;
}

/** Until so many of them wait, or `isOver` says that there is nothing to wait for. */
export async function untilWaiting(
  prisma: PrismaService,
  count = 1,
  isOver = () => false,
): Promise<void> {
  const end = Date.now() + GIVE_UP_MS;
  while (!isOver() && (await waitingForLocks(prisma)) < count) {
    if (Date.now() > end) {
      throw new Error(`Never saw ${count} transactions wait for a lock`);
    }
    await new Promise((resolve) => setTimeout(resolve, LOOK_AGAIN_MS));
  }
}
