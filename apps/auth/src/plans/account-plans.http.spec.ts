import { JwtService } from '@nestjs/jwt';
import type { AccountPlansClaims } from '@repo/common-auth';
import request from 'supertest';

import { cookiesOf, PASSWORD, useAuthApp } from '../../test/auth-app';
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

  const cookiesFor = async (email: string) =>
    cookiesOf(await auth.login(email, PASSWORD).expect(200)).map(
      (cookie) => cookie.split(';')[0],
    );

  beforeAll(async () => {
    const boss = await auth.addUser('boss@example.com');
    fake.user.rows.find(({ id }) => id === boss.id)!.role = 'ADMIN';
    cookies = await cookiesFor('boss@example.com');
  });

  beforeEach(() => {
    apiAnswer = 204;
    orders = [];
    jest.spyOn(globalThis, 'fetch').mockImplementation((url, init) => {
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

  const send = (method: 'put' | 'delete', id: string, as = cookies) =>
    request(auth.server())
      [method](`/api/auth/admin/users/${id}/plan`)
      .set('Cookie', as);
  const give = (id: string, body: object) => send('put', id).send(body);

  /** The plans of the account in the list of the admin. */
  const listed = async (email: string) => {
    const { body } = await request(auth.server())
      .get(`/api/auth/admin/users?search=${email}`)
      .set('Cookie', cookies)
      .expect(200);
    return (body as { items: { plans: unknown[] }[] }).items[0].plans;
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

    await send('delete', id).expect(204);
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
    fake.user.rows.find((row) => row.id === id)!.limitsId = 'first-id';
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
    ['a plan of a company', { plan: 'COMPANY_25' }],
    ['the free one', { plan: 'FREE' }],
    ['no time at all', { plan: 'AI', duration: { count: 0, unit: 'DAY' } }],
    ['an unknown unit', { plan: 'AI', duration: { count: 1, unit: 'YEAR' } }],
    ['a time that is no object', { plan: 'AI', duration: 'forever' }],
  ])('refuses %s', async (_, body) => {
    const { id } = fake.user.rows[0];
    await give(id, body).expect(400);
    expect(orders).toEqual([]);
  });

  it('refuses everyone but an admin, and an unknown account', async () => {
    const { id } = await auth.addUser('user@example.com');
    const user = await cookiesFor('user@example.com');
    await send('put', id, user).send({ plan: 'AI' }).expect(403);
    await send('delete', id, user).expect(403);
    await give('nobody', { plan: 'AI' }).expect(404);
    await send('delete', 'nobody').expect(404);
    expect(orders).toEqual([]);
  });
});
