import { JwtService } from '@nestjs/jwt';
import request from 'supertest';

import {
  cookiesOf,
  PASSWORD,
  useAuthApp,
} from '../../../../test/auth/auth-app';

type AskedAccount = { group: string; id: string; returned: boolean };
type Row = Record<string, unknown> & { from: string };

/** A Thursday. */
const NOW = new Date('2026-12-24T12:00:00Z');

describe('GET /api/auth/admin/steps', () => {
  const auth = useAuthApp();
  const { fake } = auth;
  let since: string | null = '2026-12-16';
  let asked: AskedAccount[] = [];

  const addUser = async (createdAt: string, more: object = {}) => {
    const { id } = await auth.addUser(`u${Date.parse(createdAt)}@example.com`);
    Object.assign(
      fake.account.rows.find((row) => row.id === id)!,
      {
        createdAt: new Date(createdAt),
        ...more,
      },
    );
    return id;
  };

  beforeAll(async () => {
    jest.useFakeTimers({
      now: NOW,
      doNotFake: [
        'nextTick',
        'setImmediate',
        'clearImmediate',
        'setTimeout',
        'clearTimeout',
        'setInterval',
        'clearInterval',
        'queueMicrotask',
        'performance',
        'hrtime',
      ],
    });
    await addUser('2026-11-02T10:00:00Z', {
      email: 'boss@example.com',
      role: 'ADMIN',
    });
    // Monday to Sunday of one week, the first of them seen again
    const back = await addUser('2026-12-07T00:00:00Z');
    await fake.refreshToken.create({
      data: { userId: back, createdAt: new Date('2026-12-14T00:00:00Z') },
    });
    const left = await addUser('2026-12-13T23:59:00Z', { emailVerified: null });
    await fake.refreshToken.create({
      data: { userId: left, createdAt: new Date('2026-12-20T23:00:00Z') },
    });
    // A deleted account still signed up
    await addUser('2026-12-23T10:00:00Z', {
      email: null,
      deletedAt: NOW,
    });
    await fake.unconfirmedAccounts.create({
      data: { day: new Date('2026-12-08'), count: 4 },
    });
  });

  afterAll(() => jest.useRealTimers());

  beforeEach(() => {
    since = '2026-12-16';
    asked = [];
    jest.spyOn(globalThis, 'fetch').mockImplementation((url, init) => {
      const token = new Headers(init?.headers)
        .get('Authorization')!
        .replace('Bearer ', '');
      new JwtService({}).verify(token, {
        publicKey: process.env.JWT_PUBLIC_KEY,
        algorithms: ['RS256'],
        audience: 'product-steps',
      });
      const body = JSON.parse(init?.body as string) as {
        accounts: AskedAccount[];
      };
      const { pathname } = new URL(url as string);
      if (pathname === '/internal/product-steps/site-counts') {
        const visit = { event: 'visit', count: 5 };
        return Promise.resolve(
          Response.json({
            since,
            counts: since
              ? [
                  { ...visit, day: '2026-12-16', source: 'direct' },
                  { ...visit, day: '2026-12-20', source: 'linkedin' },
                  { ...visit, day: '2026-12-24', source: 'linkedin' },
                  {
                    day: '2026-12-24',
                    event: 'signUpForm',
                    source: '',
                    count: 2,
                  },
                ]
              : [],
          }),
        );
      }
      expect(pathname).toBe('/internal/product-steps/accounts');
      asked.push(...body.accounts);
      return Promise.resolve(
        Response.json(
          [...new Set(body.accounts.map(({ group }) => group))].map(
            (group) => ({
              group,
              profiles: 1,
              imports: 1,
              prints: 1,
              returned: 1,
            }),
          ),
        ),
      );
    });
  });

  afterEach(() => jest.restoreAllMocks());

  const stepsAs = async (email: string, by: string) => {
    const answer = await auth.login(email, PASSWORD).expect(200);
    return request(auth.server())
      .get(`/api/auth/admin/steps?by=${by}`)
      .set(
        'Cookie',
        cookiesOf(answer).map((cookie) => cookie.split(';')[0]),
      );
  };
  const rowsBy = async (by: string) => {
    const { body, status } = await stepsAs('boss@example.com', by);
    expect(status).toBe(200);
    return body as { rows: Row[]; sources: object[] };
  };

  it('adds up weeks from Monday to Sunday', async () => {
    const { rows, sources } = await rowsBy('week');

    expect(rows).toHaveLength(12);
    expect(rows.slice(0, 3)).toEqual([
      // The week is not over, so nobody could come back a week later
      {
        from: '2026-12-21',
        visits: 5,
        signUpForms: 2,
        accounts: 1,
        confirmed: 1,
        profiles: 1,
        imports: 1,
        prints: 1,
        returned: null,
      },
      // Counting began in the middle of it
      expect.objectContaining({
        from: '2026-12-14',
        visits: 10,
        signUpForms: 0,
        accounts: 0,
        returned: null,
      }),
      // With the four that were deleted, never confirmed
      expect.objectContaining({
        from: '2026-12-07',
        visits: null,
        signUpForms: null,
        accounts: 6,
        confirmed: 1,
        returned: 1,
      }),
    ]);
    expect(sources).toEqual([
      { source: 'linkedin', visits: 10 },
      { source: 'direct', visits: 5 },
    ]);
  });

  it('adds up days and leaves out what is older than the table', async () => {
    const { rows } = await rowsBy('day');

    expect(rows).toHaveLength(30);
    expect(rows[0]).toMatchObject({ from: '2026-12-24', visits: 5 });
    expect(rows.at(-1)!.from).toBe('2026-11-25');
    expect(rows.find(({ from }) => from === '2026-12-08')).toMatchObject({
      accounts: 4,
      confirmed: 0,
    });
    // The admin signed up earlier
    expect(asked).toHaveLength(3);
  });

  it('tells the api who came back, a week after the sign-up at the earliest', async () => {
    await rowsBy('week');
    const returned = asked.filter((account) => account.returned);
    // The admin, who has just signed in, and one of the two of that week
    expect(returned.map(({ group }) => group).sort()).toEqual([
      '2026-11-02',
      '2026-12-07',
    ]);
  });

  it('knows no visits before anything was counted', async () => {
    since = null;
    const { rows, sources } = await rowsBy('day');
    expect(rows.every(({ visits }) => visits === null)).toBe(true);
    expect(sources).toEqual([]);
  });

  it('refuses everyone but an admin, and another period', async () => {
    const user = `u${Date.parse('2026-12-07T00:00:00Z')}@example.com`;
    expect((await stepsAs(user, 'day')).status).toBe(403);
    expect((await stepsAs('boss@example.com', 'year')).status).toBe(400);
    await request(auth.server())
      .get('/api/auth/admin/steps?by=day')
      .expect(401);
  });
});
