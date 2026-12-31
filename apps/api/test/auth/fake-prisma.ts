import { Prisma } from '../../src/generated/client';
import type { PrismaService } from '../../src/prisma.service';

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
    if (key === 'AND') {
      return (condition as Record<string, unknown>[]).every((part) =>
        matches(row, part),
      );
    }
    const value = row[key];
    if (typeof condition === 'object' && condition && 'contains' in condition) {
      // Every search of the service ignores case
      const { contains } = condition as { contains: string };
      return (
        typeof value === 'string' &&
        value.toLowerCase().includes(contains.toLowerCase())
      );
    }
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
      const { gt, gte, lt } = condition as {
        gt?: Date | number;
        gte?: Date | number;
        lt?: Date | number;
      };
      // As in SQL, an empty column is neither greater nor less
      if (value === null || value === undefined) return false;
      if (gt !== undefined && !((value as Date | number) > gt)) return false;
      if (gte !== undefined && !((value as Date | number) >= gte)) return false;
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
  unique: string[] = [],
) {
  const rows: Row[] = [];
  /** The error of the unique key, when another row has its values. */
  const violation = (data: Record<string, unknown>, self?: Row) =>
    unique.length > 0 &&
    // As in SQL, empty values never clash
    unique.every((key) => data[key] !== undefined && data[key] !== null) &&
    rows.some(
      (row) =>
        row !== self &&
        // `matches` also knows that two dates of one time are equal
        matches(row, Object.fromEntries(unique.map((key) => [key, data[key]]))),
    )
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
      where = {},
      orderBy,
    }: {
      where?: Record<string, unknown>;
      orderBy?: Record<string, 'asc' | 'desc'>;
    }) => {
      const found = rows.filter((row) => matches(row, where));
      if (orderBy) {
        const [[key, direction]] = Object.entries(orderBy);
        const sign = direction === 'desc' ? -1 : 1;
        found.sort(
          (a, b) =>
            sign * ((a[key] as Date).getTime() - (b[key] as Date).getTime()),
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
    /** As with `skipDuplicates`: leaves out rows whose unique key is taken. */
    createMany: ({ data }: { data: Record<string, unknown>[] }) => {
      const added = data.filter((each) => !violation(each));
      rows.push(...added.map(defaults));
      return Promise.resolve({ count: added.length });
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
    /** Copies, sorted by every key of `orderBy` in turn, cut to `take`. */
    findMany: ({
      where = {},
      orderBy = [],
      take,
      select,
    }: {
      where?: Record<string, unknown>;
      orderBy?:
        Record<string, 'asc' | 'desc'> | Record<string, 'asc' | 'desc'>[];
      take?: number;
      select?: Record<string, boolean>;
    } = {}) => {
      const compare = (a: unknown, b: unknown) =>
        a instanceof Date && b instanceof Date
          ? a.getTime() - b.getTime()
          : String(a).localeCompare(String(b));
      const found = rows
        .filter((row) => matches(row, where))
        .sort((a, b) => {
          for (const order of [orderBy].flat()) {
            const [[key, direction]] = Object.entries(order);
            const difference = compare(a[key], b[key]);
            if (difference)
              return direction === 'desc' ? -difference : difference;
          }
          return 0;
        })
        .slice(0, take)
        .map((row) =>
          select
            ? Object.fromEntries(
                Object.keys(select).map((key) => [key, row[key]]),
              )
            : { ...row },
        );
      return Promise.resolve(found);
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

  const users = table(
    (data) => ({ id: id('user'), deletedAt: null, ...data }),
    ['id'],
  );

  /** At most one for a person: `groupBy` adds nothing up. */
  const profiles = table((data) => ({ id: id('profile'), ...data }));

  const refreshTokens = table((data) => ({
    id: id('token'),
    revokedAt: null,
    persistent: false,
    createdAt: now(),
    ...data,
  }));

  const fake = {
    account: table(
      (data) => ({
        id: id('user'),
        emailVerified: null,
        deletedAt: null,
        emailHash: null,
        passwordHash: null,
        googleSub: null,
        limitsId: null,
        emailChangedAt: null,
        sharingBlockedAt: null,
        companyId: null,
        employeeId: null,
        deactivatedAt: null,
        role: 'USER',
        features: [],
        createdAt: now(),
        updatedAt: now(),
        ...data,
      }),
      ['email'],
    ),
    companyInvitation: table(
      (data) => ({
        id: id('company-invitation'),
        acceptedAt: null,
        revokedAt: null,
        createdAt: now(),
        ...data,
      }),
      ['codeHash'],
    ),
    emailCode: table((data) => ({
      id: id('code'),
      attempts: 0,
      sentVia: 'RESEND',
      consumedAt: null,
      createdAt: now(),
      ...data,
    })),
    refreshToken: {
      ...refreshTokens,
      /** The last token of each user. */
      groupBy: async ({ where }: { where: Record<string, unknown> }) => {
        const last = new Map<unknown, unknown>();
        const orderBy = { createdAt: 'asc' as const };
        const found = await refreshTokens.findMany({ where, orderBy });
        for (const row of found) last.set(row.userId, row.createdAt);
        return [...last].map(([userId, createdAt]) => ({
          userId,
          _max: { createdAt },
        }));
      },
    },
    unconfirmedAccounts: table(
      (data) => ({ id: id('day'), count: 0, ...data }),
      ['day'],
    ),
    /** What the rest of the api keeps of the same person. */
    user: {
      ...users,
      upsert: async ({ where, create, update }: Record<string, object>) =>
        (await users.findUnique({ where: where as { id: string } }))
          ? users.update({
              where: where as { id: string },
              data: { ...update },
            })
          : users.create({ data: { ...create } }),
    },
    organization: table((data) => ({ id: id('organization'), ...data })),
    organizationManager: table(
      (data) => ({ id: id('manager'), ...data }),
      ['userId'],
    ),
    employee: table(
      (data) => ({ id: id('employee'), userId: null, ...data }),
      ['userId'],
    ),
    profileData: {
      ...profiles,
      groupBy: async ({ where }: { where: Record<string, unknown> }) =>
        (await profiles.findMany({ where })).map(
          ({ createdById, updatedAt }) => ({
            createdById,
            _max: { updatedAt },
          }),
        ),
    },
    siteCount: table((data) => ({ id: id('site-count'), ...data })),
    usageCounter: table((data) => ({ id: id('usage'), ...data })),
    // Never filled: deleting the data of a user looks into each
    ...Object.fromEntries(
      [
        'resumeLink',
        'handle',
        'job',
        'userPreferences',
        'vacancy',
        'skillGroup',
        'photo',
        'personSkill',
        'experience',
        'profileRevision',
        'notification',
      ].map((name) => [name, table((data) => ({ id: id(name), ...data }))]),
    ),
    planRequest: table(
      (data) => ({
        id: id('request'),
        createdAt: now(),
        closedAt: null,
        ...data,
      }),
      ['userId', 'plan'],
    ),
    accountPlan: table(
      (data) => ({ id: id('plan'), endsAt: null, seenAt: null, ...data }),
      ['limitsId', 'plan'],
    ),
    planInvitation: table((data) => ({
      id: id('invitation'),
      uses: 0,
      revokedAt: null,
      createdAt: now(),
      ...data,
    })),
    planInvitationUse: table(
      (data) => ({ id: id('use'), usedAt: now(), ...data }),
      ['invitationId', 'limitsId'],
    ),
    businessRequest: table((data) => ({
      id: id('business-request'),
      createdAt: now(),
      answeredAt: null,
      ...data,
    })),
    feedback: table((data) => ({
      id: id('feedback'),
      createdAt: now(),
      fixedAt: null,
      ...data,
    })),
    /**
     * Neither form isolates or rolls back: the array applies each query as it
     * is built, the function gets the fake itself.
     */
    $transaction: (
      work: Promise<unknown>[] | ((tx: unknown) => Promise<unknown>),
    ): Promise<unknown> =>
      typeof work === 'function' ? work(fake) : Promise.all(work),
    /** Only locks are sent as raw SQL; there is nothing to lock here. */
    $queryRaw: () => Promise.resolve([]),
    $executeRaw: () => Promise.resolve(0),
  };

  return { fake, prisma: fake as unknown as PrismaService };
}
