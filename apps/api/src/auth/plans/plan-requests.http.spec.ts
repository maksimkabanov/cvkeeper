import request from 'supertest';

import { cookiesOf, useAuthApp } from '../../../test/auth/auth-app';
import { CONTACT_EMAIL } from '../mail/email-layout';
import type { PlanOffersDto } from './plan-requests.dto';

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
      accept: (code: string) =>
        request(auth.server())
          .post(`/api/auth/plan-invitations/${code}/accept`)
          .set('Cookie', cookies),
      /** Only for an admin. */
      give: (userId: string, body: object) =>
        request(auth.server())
          .put(`/api/auth/admin/users/${userId}/plan`)
          .set('Cookie', cookies)
          .send(body),
      invite: (plan: string) =>
        request(auth.server())
          .post('/api/auth/admin/plan-invitations')
          .set('Cookie', cookies)
          .send({
            plan,
            duration: { count: 1, unit: 'MONTH' },
            maxUses: 1,
            openFor: { count: 1, unit: 'DAY' },
          }),
    };
  };

  const makeAdmin = (id: string) => {
    fake.account.rows.find((row) => row.id === id)!.role = 'ADMIN';
  };

  it('offers the plans with their prices', async () => {
    const user = await signedIn('offers@example.com');

    const { body } = await user.get('plan-requests').expect(200);

    expect(body).toEqual({
      plans: [
        {
          plan: 'PLUS',
          priceCents: 399,
          requested: false,
          requestedAt: null,
          freeMonth: false,
        },
        {
          plan: 'AI',
          priceCents: 1199,
          requested: false,
          requestedAt: null,
          freeMonth: true,
        },
      ],
      companyPlans: [
        {
          plan: 'COMPANY_25',
          priceCents: 2900,
          requested: false,
          requestedAt: null,
          freeMonth: false,
        },
        {
          plan: 'COMPANY_100',
          priceCents: 8900,
          requested: false,
          requestedAt: null,
          freeMonth: false,
        },
        {
          plan: 'COMPANY_300',
          priceCents: 21900,
          requested: false,
          requestedAt: null,
          freeMonth: false,
        },
      ],
    });
  });

  it('gives the free month once: not to who has or had the plan', async () => {
    const user = await signedIn('month@example.com');
    const freeMonths = async () => {
      const { body } = await user.get('plan-requests').expect(200);
      const { plans } = body as PlanOffersDto;
      return plans.flatMap(({ plan, freeMonth }) => (freeMonth ? [plan] : []));
    };
    expect(await freeMonths()).toEqual(['AI']);

    makeAdmin(user.id);
    const duration = { count: 1, unit: 'MONTH' };
    await user.give(user.id, { plan: 'AI', duration }).expect(200);
    expect(await freeMonths()).toEqual([]);

    fake.accountPlan.rows[0].endsAt = new Date(Date.now() - 60_000);
    expect(await freeMonths()).toEqual([]);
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

  it('tells us by an email of a new request, not of a repeated one', async () => {
    const user = await signedIn('told-plan@example.com');
    const before = auth.mailTo(CONTACT_EMAIL).length;
    const mails = () => auth.mailTo(CONTACT_EMAIL).slice(before);

    await user.ask({ plan: 'PLUS', source: 'PARSES' }).expect(200);
    await user.ask({ plan: 'PLUS', source: 'ACCOUNT' }).expect(200);
    expect(mails()).toHaveLength(1);
    expect(mails()[0].text).toContain('/workplace/admin/plan-requests');
    expect(mails()[0].html).not.toContain('told-plan@example.com');

    // Closed by a plan, then asked for anew
    fake.planRequest.rows[0].closedAt = new Date();
    await user.ask({ plan: 'PLUS', source: 'ACCOUNT' }).expect(200);
    expect(mails()).toHaveLength(2);
  });

  it('keeps a request for a plan of a company only from its people', async () => {
    const user = await signedIn('manager@example.com');
    const ask = () => user.ask({ plan: 'COMPANY_100', source: 'EMPLOYEES' });

    expect((await ask().expect(409)).body.code).toBe('COMPANIES_ONLY');
    expect(fake.planRequest.rows).toEqual([]);

    await auth.addCompany('of-manager', 'boss-of-manager', [user.id]);
    const { body } = await ask().expect(200);
    expect(body.companyPlans).toContainEqual({
      plan: 'COMPANY_100',
      priceCents: 8900,
      requested: true,
      requestedAt: expect.any(String),
      freeMonth: false,
    });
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
      fake.account.rows.find((row) => row.id === user.id)!,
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
    const boss = async (name: string) => {
      const admin = await signedIn(`boss-${name}@example.com`);
      makeAdmin(admin.id);
      return {
        ...admin,
        open: async () =>
          (await admin.get('admin/plan-requests').expect(200)).body as {
            items: Record<string, unknown>[];
            totals: { plan: string; count: number }[];
          },
      };
    };

    it('closes every request of who got any plan, until they ask again', async () => {
      const admin = await boss('give');
      const user = await signedIn('upgrade@example.com');
      const other = await signedIn('waits@example.com');
      await user.ask({ plan: 'PLUS', source: 'PARSES' }).expect(200);
      await user.ask({ plan: 'AI', source: 'PARSES' }).expect(200);
      await other.ask({ plan: 'AI', source: 'ACCOUNT' }).expect(200);

      await admin.give(user.id, { plan: 'PLUS' }).expect(200);

      const { items, totals } = await admin.open();
      expect(items).toEqual([
        expect.objectContaining({ email: 'waits@example.com' }),
      ]);
      expect(totals).toContainEqual({ plan: 'AI', count: 1 });
      expect(totals).toContainEqual({ plan: 'PLUS', count: 0 });
      const { body } = await user.get('plan-requests').expect(200);
      expect(body.plans).toEqual([
        expect.objectContaining({ requested: false, requestedAt: null }),
        expect.objectContaining({ requested: false, requestedAt: null }),
      ]);

      await user.ask({ plan: 'AI', source: 'ACCOUNT' }).expect(200);
      expect((await admin.open()).items[0]).toMatchObject({
        email: 'upgrade@example.com',
        plan: 'AI',
        source: 'ACCOUNT',
        plans: [{ plan: 'PLUS', endsAt: null }],
        holder: { id: user.id, email: 'upgrade@example.com', company: null },
      });
    });

    it.each(['PLUS', 'AI'])(
      'keeps no request for %s from who has the best plan, as from an old page',
      async (plan) => {
        const name = plan.toLowerCase();
        const admin = await boss(`old-${name}`);
        const user = await signedIn(`old-page-${name}@example.com`);
        await user.ask({ plan, source: 'ACCOUNT' }).expect(200);
        await admin.give(user.id, { plan: 'AI' }).expect(200);

        await user.ask({ plan, source: 'ACCOUNT' }).expect(200);

        expect((await admin.open()).items).toEqual([]);
      },
    );

    it('closes the requests of who accepted an invitation', async () => {
      const admin = await boss('link');
      const user = await signedIn('invited@example.com');
      await user.ask({ plan: 'AI', source: 'ACCOUNT' }).expect(200);
      const { code } = (await admin.invite('PLUS').expect(201)).body as {
        code: string;
      };

      await user.accept(code).expect(200);

      expect((await admin.open()).items).toEqual([]);
    });

    it('names the owner for a request of an employee, and closes those of all', async () => {
      const admin = await boss('company');
      const owner = await signedIn('owner@example.com');
      const employee = await signedIn('employee@example.com');
      await auth.addCompany('acme', owner.id, [employee.id]);
      const request = { plan: 'COMPANY_100', source: 'EMPLOYEES' };
      await owner.ask(request).expect(200);
      await employee.ask(request).expect(200);
      const holder = {
        id: owner.id,
        email: 'owner@example.com',
        company: 'Acme',
      };
      expect((await admin.open()).items).toEqual([
        expect.objectContaining({ holder, plans: [] }),
        expect.objectContaining({ holder, plans: [] }),
      ]);

      await admin.give(owner.id, { plan: 'COMPANY_25' }).expect(200);
      expect((await admin.open()).items).toEqual([]);

      await employee.ask(request).expect(200);
      expect((await admin.open()).items).toEqual([
        expect.objectContaining({
          email: 'employee@example.com',
          holder,
          plans: [{ plan: 'COMPANY_25', endsAt: null }],
        }),
      ]);

      await admin.give(owner.id, { plan: 'COMPANY_100' }).expect(200);
      await employee.ask(request).expect(200);
      expect((await admin.open()).items).toEqual([]);
    });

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
          plans: [],
          holder: {
            id: user.id,
            email: 'client@example.com',
            company: null,
          },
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
