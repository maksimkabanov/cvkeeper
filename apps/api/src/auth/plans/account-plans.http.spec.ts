import { JwtService } from '@nestjs/jwt';
import type { AccountPlansClaims, CompanyMembership } from '@repo/common-auth';
import request from 'supertest';

import { cookiesOf, PASSWORD, useAuthApp } from '../../../test/auth/auth-app';
import { PlansDeliveryService } from './plans-delivery.service';

type Order = AccountPlansClaims & { sub: string };

const DAY_MS = 24 * 60 * 60 * 1000;

describe('/api/auth/admin/users/:id/plan', () => {
  const auth = useAuthApp();
  const { fake } = auth;
  let apiAnswer: number;
  /** What the api was told, by tokens it would accept. */
  let orders: Order[];
  let cookies: string[];
  /** The accounts with a company, as the api knows them; undefined when it is away. */
  let companies: CompanyMembership[] | undefined;

  const cookiesFor = async (email: string) =>
    cookiesOf(await auth.login(email, PASSWORD).expect(200)).map(
      (cookie) => cookie.split(';')[0],
    );

  beforeAll(async () => {
    const boss = await auth.addUser('boss@example.com');
    fake.account.rows.find(({ id }) => id === boss.id)!.role = 'ADMIN';
    cookies = await cookiesFor('boss@example.com');
  });

  beforeEach(() => {
    apiAnswer = 204;
    orders = [];
    companies = [];
    jest.spyOn(globalThis, 'fetch').mockImplementation((url, init) => {
      if ((url as string).endsWith('/internal/company-memberships')) {
        const { userIds } = JSON.parse(init!.body as string) as {
          userIds: string[];
        };
        return Promise.resolve(
          companies
            ? Response.json(
                companies.filter(({ userId }) => userIds.includes(userId)),
              )
            : new Response(null, { status: 503 }),
        );
      }
      expect(new URL(url as string).pathname).toBe('/internal/account-plans');
      expect(init?.method).toBe('PUT');
      const token = new Headers(init?.headers)
        .get('Authorization')!
        .replace('Bearer ', '');
      orders.push(
        new JwtService({}).verify<Order>(token, {
          publicKey: process.env.JWT_PUBLIC_KEY,
          algorithms: ['RS256'],
          audience: 'account-plans',
        }),
      );
      return Promise.resolve(new Response(null, { status: apiAnswer }));
    });
  });

  afterEach(() => jest.restoreAllMocks());

  const send = (method: 'put' | 'delete', path: string, as: string[]) =>
    request(auth.server())
      [method](`/api/auth/admin/users/${path}`)
      .set('Cookie', as);
  const give = (id: string, body: object, as = cookies) =>
    send('put', `${id}/plan`, as).send(body);
  const take = (id: string, plan = 'PLUS', as = cookies) =>
    send('delete', `${id}/plan?plan=${plan}`, as);

  /** The plans of the account in the list of the admin. */
  const listed = async (email: string) => (await account(email)).plans;
  const account = async (email: string) => {
    const { body } = await request(auth.server())
      .get(`/api/auth/admin/users?search=${email}`)
      .set('Cookie', cookies)
      .expect(200);
    return (body as { items: { plans: unknown[]; company?: object }[] })
      .items[0];
  };

  it('gives a plan until its end, changes it and takes it away', async () => {
    const { id } = await auth.addUser('anna@example.com');
    expect(await listed('anna@example.com')).toEqual([]);

    const before = Date.now();
    const { body } = await give(id, {
      plan: 'AI',
      duration: { count: 14, unit: 'DAY' },
    }).expect(200);
    const [{ endsAt }] = body as { endsAt: string }[];
    expect(new Date(endsAt).getTime() - before).toBeGreaterThanOrEqual(
      14 * DAY_MS,
    );
    expect(await listed('anna@example.com')).toEqual([{ plan: 'AI', endsAt }]);

    // Lower and without an end: what the admin sets is what counts
    await give(id, { plan: 'PLUS' }).expect(200);
    expect(await listed('anna@example.com')).toEqual([
      { plan: 'PLUS', endsAt: null },
    ]);

    await take(id).expect(204);
    expect(await listed('anna@example.com')).toEqual([]);

    expect(orders).toEqual([
      expect.objectContaining({
        sub: id,
        version: 1,
        plans: [{ plan: 'AI', endsAt }],
      }),
      expect.objectContaining({
        version: 2,
        plans: [{ plan: 'PLUS', endsAt: null }],
      }),
      expect.objectContaining({ version: 3, plans: [] }),
    ]);
  });

  it('shows an ended plan no more', async () => {
    const { id } = await auth.addUser('ended@example.com');
    await give(id, {
      plan: 'PLUS',
      duration: { count: 1, unit: 'MONTH' },
    }).expect(200);
    fake.accountPlan.rows.find(({ limitsId }) => limitsId === id)!.endsAt =
      new Date(Date.now() - 1);
    expect(await listed('ended@example.com')).toEqual([]);
  });

  it('keeps the plan with the limits when the account is made again', async () => {
    const { id } = await auth.addUser('again@example.com');
    fake.account.rows.find((row) => row.id === id)!.limitsId = 'first-id';
    await give(id, { plan: 'PLUS' }).expect(200);
    expect(orders).toEqual([expect.objectContaining({ sub: 'first-id' })]);
    expect(await listed('again@example.com')).toHaveLength(1);
  });

  it('tells the api later when it does not answer', async () => {
    const { id } = await auth.addUser('later@example.com');
    apiAnswer = 503;
    await give(id, { plan: 'PLUS' }).expect(200);

    apiAnswer = 204;
    const delivery = auth.app().get(PlansDeliveryService);
    await delivery.deliverPending();
    await delivery.deliverPending();
    // Refused, then confirmed, then nothing left to tell
    expect(orders.map(({ sub, version }) => [sub, version])).toEqual([
      [id, 1],
      [id, 1],
    ]);
  });

  it.each([
    ['the free one', { plan: 'FREE' }],
    ['no time at all', { plan: 'AI', duration: { count: 0, unit: 'DAY' } }],
    ['an unknown unit', { plan: 'AI', duration: { count: 1, unit: 'YEAR' } }],
    ['a time that is no object', { plan: 'AI', duration: 'forever' }],
  ])('refuses %s', async (_, body) => {
    const { id } = fake.account.rows[0];
    await give(id, body).expect(400);
    expect(orders).toEqual([]);
  });

  it('gives the owner a plan for the company, apart from an own one', async () => {
    const { id } = await auth.addUser('owner@example.com');
    await give(id, { plan: 'AI' }).expect(200);
    companies = [{ userId: id, company: 'Acme', owner: true }];
    expect(await account('owner@example.com')).toMatchObject({
      plans: [],
      company: { name: 'Acme', owner: true },
    });

    await give(id, { plan: 'COMPANY_25' }).expect(200);
    await give(id, { plan: 'COMPANY_100' }).expect(200);
    const company = { plan: 'COMPANY_100', endsAt: null };
    expect(await listed('owner@example.com')).toEqual([company]);
    // The api is told both and reads the kind the account has
    const alone = { plan: 'AI', endsAt: null };
    expect(orders.at(-1)!.plans).toHaveLength(2);
    expect(orders.at(-1)!.plans).toEqual(
      expect.arrayContaining([alone, company]),
    );

    // As a page would that was loaded before there was a company
    await take(id, 'AI').expect(409);
    await take(id, 'COMPANY_100').expect(204);
    expect(await listed('owner@example.com')).toEqual([]);
    expect(orders.at(-1)!.plans).toEqual([alone]);
  });

  it('shows a plan that waits for a company, and takes only it away', async () => {
    const { id } = await auth.addUser('waiting@example.com');
    await give(id, { plan: 'AI' }).expect(200);
    const waiting = { plan: 'COMPANY_25', endsAt: null };
    await auth.fake.accountPlan.create({ data: { limitsId: id, ...waiting } });
    const alone = { plan: 'AI', endsAt: null };
    const plans = await listed('waiting@example.com');
    expect(plans).toHaveLength(2);
    expect(plans).toEqual(expect.arrayContaining([alone, waiting]));

    await take(id, 'COMPANY_25').expect(204);

    expect(await listed('waiting@example.com')).toEqual([alone]);
    expect(orders.at(-1)!.plans).toEqual([alone]);
  });

  it.each([
    [
      'a plan of a company to a person',
      'COMPANY_25',
      undefined,
      'COMPANIES_ONLY',
    ],
    [
      'a plan of a company to one of its people',
      'COMPANY_25',
      false,
      'OWNER_ONLY',
    ],
    ['a plan of a person to an owner', 'PLUS', true, 'INDIVIDUALS_ONLY'],
    ['a plan of a person to an employee', 'PLUS', false, 'INDIVIDUALS_ONLY'],
  ])('refuses %s', async (name, plan, owner, code) => {
    const { id } = await auth.addUser(
      `${name.replaceAll(' ', '-')}@example.com`,
    );
    if (owner !== undefined) {
      companies = [{ userId: id, company: 'Acme', owner }];
    }
    const { body } = await give(id, { plan }).expect(409);
    expect(body).toMatchObject({ code });
    expect(orders).toEqual([]);
  });

  it('gives nothing while it cannot ask whose the account is', async () => {
    const { id } = await auth.addUser('unknown-kind@example.com');
    companies = undefined;
    await give(id, { plan: 'PLUS' }).expect(503);
    await take(id).expect(503);
    expect(orders).toEqual([]);
    // The list stays of use, and tells that it does not know
    const { body } = await request(auth.server())
      .get('/api/auth/admin/users')
      .set('Cookie', cookies)
      .expect(200);
    expect((body as { items: object[] }).items[0]).toMatchObject({
      company: null,
    });
  });

  it('refuses everyone but an admin, and an unknown account', async () => {
    const { id } = await auth.addUser('user@example.com');
    const user = await cookiesFor('user@example.com');
    await give(id, { plan: 'AI' }, user).expect(403);
    await take(id, 'PLUS', user).expect(403);
    await give('nobody', { plan: 'AI' }).expect(404);
    await take('nobody').expect(404);
    expect(orders).toEqual([]);
  });
});
