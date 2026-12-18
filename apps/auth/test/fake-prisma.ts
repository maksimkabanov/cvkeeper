import { Prisma } from '../src/generated/client';
import type { PrismaService } from '../src/prisma.service';

/**
 * In-memory stand-in for the parts of `PrismaService` that the email code and
 * password flows use. Supports only the query shapes those services send.
 * Test helper: imported only by `*.spec.ts`.
 */

type Row = Record<string, unknown> & { id: string };

function matches(row: Row, where: Record<string, unknown>): boolean {
  return Object.entries(where).every(([key, condition]) => {
    if (key === 'OR') {
      return (condition as Record<string, unknown>[]).some((part) =>
        matches(row, part),
      );
    }
    const value = row[key];
    if (condition === null) return value === null || value === undefined;
    if (typeof condition === 'object' && 'in' in condition) {
      return (condition as { in: unknown[] }).in.includes(value);
    }
    if (typeof condition === 'object' && 'not' in condition) {
      const { not } = condition;
      return not === null
        ? value !== null && value !== undefined
        : value !== not;
    }
    if (condition instanceof Date) {
      return value instanceof Date && value.getTime() === condition.getTime();
    }
    if (typeof condition === 'object') {
      const { gt, lt } = condition as {
        gt?: Date | number;
        lt?: Date | number;
      };
      // As in SQL, an empty column is neither greater nor less
      if (value === null || value === undefined) return false;
      if (gt !== undefined && !((value as Date | number) > gt)) return false;
      if (lt !== undefined && !((value as Date | number) < lt)) return false;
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

function table(
  defaults: (data: Record<string, unknown>) => Row,
  unique?: string,
) {
  const rows: Row[] = [];
  /** The error of a unique column, when another row has the value. */
  const violation = (data: Record<string, unknown>, self?: Row) =>
    unique !== undefined &&
    data[unique] !== undefined &&
    // As in SQL, empty values never clash
    data[unique] !== null &&
    rows.some((row) => row !== self && row[unique] === data[unique])
      ? new Prisma.PrismaClientKnownRequestError('Unique constraint failed', {
          code: 'P2002',
          clientVersion: 'fake',
        })
      : undefined;
  return {
    rows,
    /** A copy, as from a database: later updates do not reach it. */
    findUnique: ({ where }: { where: Record<string, unknown> }) => {
      const row = rows.find((r) => matches(r, where));
      return Promise.resolve(row ? { ...row } : null);
    },
    findFirst: ({
      where,
      orderBy,
    }: {
      where: Record<string, unknown>;
      orderBy?: { createdAt: 'desc' } | { deletedAt: 'desc' };
    }) => {
      const found = rows.filter((row) => matches(row, where));
      if (orderBy) {
        const [key] = Object.keys(orderBy);
        found.sort(
          (a, b) => (b[key] as Date).getTime() - (a[key] as Date).getTime(),
        );
      }
      return Promise.resolve(found[0] ?? null);
    },
    create: ({ data }: { data: Record<string, unknown> }) => {
      const taken = violation(data);
      if (taken) return Promise.reject(taken);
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
      const taken = violation(data, row);
      if (taken) return Promise.reject(taken);
      apply(row, data);
      return Promise.resolve(row);
    },
    count: ({ where }: { where: Record<string, unknown> }) =>
      Promise.resolve(rows.filter((row) => matches(row, where)).length),
    findMany: ({ where = {} }: { where?: Record<string, unknown> } = {}) =>
      Promise.resolve(rows.filter((row) => matches(row, where))),
    upsert: ({
      where,
      create,
    }: {
      where: Record<string, unknown>;
      create: Record<string, unknown>;
    }) => {
      const existing = rows.find((row) => matches(row, where));
      const row = existing ?? defaults(create);
      if (!existing) rows.push(row);
      return Promise.resolve(row);
    },
    deleteMany: ({ where }: { where: Record<string, unknown> }) => {
      const gone = rows.filter((row) => matches(row, where));
      for (const row of gone) rows.splice(rows.indexOf(row), 1);
      return Promise.resolve({ count: gone.length });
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
    user: table(
      (data) => ({
        id: id('user'),
        emailVerified: null,
        deletedAt: null,
        emailHash: null,
        limitsId: null,
        createdAt: now(),
        updatedAt: now(),
        ...data,
      }),
      'email',
    ),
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
    accountDeletion: table((data) => ({
      id: id('deletion'),
      requestedAt: now(),
      ...data,
    })),
    /** The array form; the fake applies each query as it is built. */
    $transaction: (queries: Promise<unknown>[]) => Promise.all(queries),
  };

  return { fake, prisma: fake as unknown as PrismaService };
}
