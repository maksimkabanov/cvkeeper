import request from 'supertest';

import { cookiesOf, useAuthApp } from '../../test/auth-app';

describe('Requests for paid plans', () => {
  const auth = useAuthApp();
  const { fake } = auth;

  beforeEach(() => fake.planRequest.rows.splice(0));

  /** Makes an account and returns its requests with the cookies of a sign-in. */
  const signedIn = async (email: string) => {
    const { id } = await auth.addUser(email);
    const cookies = cookiesOf(await auth.login(email).expect(200)).map(
      (cookie) => cookie.split(';')[0],
    );
    return {
      id,
      get: (path: string) =>
        request(auth.server()).get(`/api/auth/${path}`).set('Cookie', cookies),
      ask: (body: object) =>
        request(auth.server())
          .post('/api/auth/plan-requests')
          .set('Cookie', cookies)
          .send(body),
    };
  };

  const makeAdmin = (id: string) => {
    fake.user.rows.find((row) => row.id === id)!.role = 'ADMIN';
  };

  it('offers the plans with their prices', async () => {
    const user = await signedIn('offers@example.com');

    const { body } = await user.get('plan-requests').expect(200);

    expect(body).toEqual({
      plans: [
        { plan: 'PLUS', priceCents: 399, requested: false },
        { plan: 'AI', priceCents: 1199, requested: false },
      ],
      companyPlans: [
        { plan: 'COMPANY_25', priceCents: 2900, requested: false },
        { plan: 'COMPANY_100', priceCents: 8900, requested: false },
        { plan: 'COMPANY_300', priceCents: 21900, requested: false },
      ],
    });
  });

  it('keeps a request with the price shown and what led to it', async () => {
    const user = await signedIn('asks@example.com');
    const other = await signedIn('other@example.com');

    const { body } = await user
      .ask({ plan: 'AI', source: 'PRINTS' })
      .expect(200);

    expect(body.plans).toEqual([
      expect.objectContaining({ plan: 'PLUS', requested: false }),
      expect.objectContaining({ plan: 'AI', requested: true }),
    ]);
    expect(fake.planRequest.rows).toEqual([
      expect.objectContaining({
        userId: user.id,
        plan: 'AI',
        priceCents: 1199,
        source: 'PRINTS',
      }),
    ]);
    const others = await other.get('plan-requests').expect(200);
    expect(others.body.plans).toEqual([
      expect.objectContaining({ requested: false }),
      expect.objectContaining({ requested: false }),
    ]);
  });

  it('keeps the first request when the same plan is asked for again', async () => {
    const user = await signedIn('twice@example.com');
    await user.ask({ plan: 'PLUS', source: 'PARSES' }).expect(200);
    await user.ask({ plan: 'PLUS', source: 'ACCOUNT' }).expect(200);
    await user.ask({ plan: 'AI', source: 'ACCOUNT' }).expect(200);

    expect(
      fake.planRequest.rows.map(({ plan, source }) => [plan, source]),
    ).toEqual([
      ['PLUS', 'PARSES'],
      ['AI', 'ACCOUNT'],
    ]);
  });

  it('keeps a request for a plan of a company only from its people', async () => {
    const user = await signedIn('manager@example.com');
    let companies: object | undefined;
    const api = jest
      .spyOn(globalThis, 'fetch')
      .mockImplementation(() =>
        Promise.resolve(
          companies
            ? Response.json(companies)
            : new Response(null, { status: 503 }),
        ),
      );
    const ask = () => user.ask({ plan: 'COMPANY_100', source: 'EMPLOYEES' });

    await ask().expect(503);
    companies = [];
    expect((await ask().expect(409)).body.code).toBe('COMPANIES_ONLY');
    expect(fake.planRequest.rows).toEqual([]);

    companies = [{ userId: user.id, company: 'Acme', owner: false }];
    const { body } = await ask().expect(200);
    expect(body.companyPlans).toContainEqual({
      plan: 'COMPANY_100',
      priceCents: 8900,
      requested: true,
    });
    api.mockRestore();
  });

  it('refuses unknown plans and sources, and a price of the client', async () => {
    const user = await signedIn('wrong@example.com');
    await user.ask({ plan: 'GOLD', source: 'ACCOUNT' }).expect(400);
    await user.ask({ plan: 'PLUS', source: 'elsewhere' }).expect(400);
    await user
      .ask({ plan: 'PLUS', source: 'ACCOUNT', priceCents: 1 })
      .expect(400);
    expect(fake.planRequest.rows).toEqual([]);
  });

  it('refuses a deleted account whose access token still works', async () => {
    const user = await signedIn('gone@example.com');
    Object.assign(
      fake.user.rows.find((row) => row.id === user.id)!,
      {
        deletedAt: new Date(),
        email: null,
      },
    );

    await user.ask({ plan: 'PLUS', source: 'ACCOUNT' }).expect(401);
    expect(fake.planRequest.rows).toEqual([]);
  });

  it('needs a sign-in', async () => {
    await auth.get('plan-requests').expect(401);
    await auth
      .post('plan-requests', { plan: 'PLUS', source: 'ACCOUNT' })
      .expect(401);
  });

  describe('list of the admin', () => {
    it('shows who asked, newest first, page by page, with totals', async () => {
      const admin = await signedIn('boss@example.com');
      makeAdmin(admin.id);
      const user = await signedIn('client@example.com');
      const start = Date.UTC(2026, 0, 1);
      for (const [index, [userId, plan]] of [
        [admin.id, 'PLUS'],
        [user.id, 'PLUS'],
        [user.id, 'AI'],
      ].entries()) {
        await fake.planRequest.create({
          data: {
            userId,
            plan,
            priceCents: 399,
            source: 'PROFILES',
            createdAt: new Date(start + index * 60_000),
          },
        });
      }

      const first = (await admin.get('admin/plan-requests?limit=2').expect(200))
        .body;
      expect(first.items).toEqual([
        expect.objectContaining({ plan: 'AI', email: 'client@example.com' }),
        {
          id: expect.any(String),
          plan: 'PLUS',
          priceCents: 399,
          source: 'PROFILES',
          createdAt: new Date(start + 60_000).toISOString(),
          name: 'Test User',
          email: 'client@example.com',
        },
      ]);
      expect(first.totals).toEqual([
        { plan: 'PLUS', count: 2 },
        { plan: 'AI', count: 1 },
        { plan: 'COMPANY_25', count: 0 },
        { plan: 'COMPANY_100', count: 0 },
        { plan: 'COMPANY_300', count: 0 },
      ]);

      const second = (
        await admin
          .get(`admin/plan-requests?limit=2&cursor=${first.nextCursor}`)
          .expect(200)
      ).body;
      expect(second.items).toEqual([
        expect.objectContaining({ email: 'boss@example.com' }),
      ]);
      expect(second.nextCursor).toBeNull();
      expect(second.totals).toEqual(first.totals);
    });

    it('refuses everyone but an admin', async () => {
      const user = await signedIn('curious@example.com');
      await user.get('admin/plan-requests').expect(403);
      await auth.get('admin/plan-requests').expect(401);
    });
  });
});
