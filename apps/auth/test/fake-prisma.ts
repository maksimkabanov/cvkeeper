import type { PrismaService } from '../src/prisma.service';

/**
 * In-memory stand-in for the parts of `PrismaService` that the email code and
 * password flows use. Supports only the query shapes those services send.
 * Test helper: imported only by `*.spec.ts`.
 */

type Row = Record<string, unknown> & { id: string };

function matches(row: Row, where: Record<string, unknown>): boolean {
  return Object.entries(where).every(([key, condition]) => {
    const value = row[key];
    if (condition === null) return value === null || value === undefined;
    if (condition instanceof Date) {
      return value instanceof Date && value.getTime() === condition.getTime();
    }
    if (typeof condition === 'object') {
      const { gt, lt } = condition as { gt?: Date | number; lt?: number };
      if (gt !== undefined && !((value as Date | number) > gt)) return false;
      if (lt !== undefined && !((value as number) < lt)) return false;
      return true;
    }
    return value === condition;
  });
}

function apply(row: Row, data: Record<string, unknown>) {
  for (const [key, value] of Object.entries(data)) {
    const increment = (value as { increment?: number } | null)?.increment;
    row[key] =
      increment !== undefined ? (row[key] as number) + increment : value;
  }
}

function table(defaults: (data: Record<string, unknown>) => Row) {
  const rows: Row[] = [];
  return {
    rows,
    findUnique: ({ where }: { where: Record<string, unknown> }) =>
      Promise.resolve(rows.find((row) => matches(row, where)) ?? null),
    findFirst: ({
      where,
      orderBy,
    }: {
      where: Record<string, unknown>;
      orderBy?: { createdAt: 'desc' };
    }) => {
      const found = rows.filter((row) => matches(row, where));
      if (orderBy) {
        found.sort(
          (a, b) =>
            (b.createdAt as Date).getTime() - (a.createdAt as Date).getTime(),
        );
      }
      return Promise.resolve(found[0] ?? null);
    },
    create: ({ data }: { data: Record<string, unknown> }) => {
      const row = defaults(data);
      rows.push(row);
      return Promise.resolve(row);
    },
    update: ({
      where,
      data,
    }: {
      where: Record<string, unknown>;
      data: Record<string, unknown>;
    }) => {
      const row = rows.find((r) => matches(r, where));
      if (!row) return Promise.reject(new Error('Record not found'));
      apply(row, data);
      return Promise.resolve(row);
    },
    updateMany: ({
      where,
      data,
    }: {
      where: Record<string, unknown>;
      data: Record<string, unknown>;
    }) => {
      const found = rows.filter((row) => matches(row, where));
      for (const row of found) apply(row, data);
      return Promise.resolve({ count: found.length });
    },
  };
}

export function createFakePrisma() {
  let nextId = 0;
  const id = (prefix: string) => `${prefix}-${++nextId}`;
  const now = () => new Date();

  const fake = {
    user: table((data) => ({
      id: id('user'),
      emailVerified: null,
      createdAt: now(),
      updatedAt: now(),
      ...data,
    })),
    emailCode: table((data) => ({
      id: id('code'),
      attempts: 0,
      consumedAt: null,
      createdAt: now(),
      ...data,
    })),
    refreshToken: table((data) => ({
      id: id('token'),
      revokedAt: null,
      persistent: false,
      createdAt: now(),
      ...data,
    })),
  };

  return { fake, prisma: fake as unknown as PrismaService };
}
