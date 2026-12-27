import type { CompanyMembership } from '@repo/common-auth';
import request from 'supertest';

import { cookiesOf, PASSWORD, useAuthApp } from '../../../test/auth/auth-app';
import { INVITATION_VIEWS_PER_WINDOW } from '../rate-limits';

type Invitation = {
  id: string;
  code: string;
  uses: number;
  revokedAt: string | null;
};

const OFFER = {
  plan: 'PLUS',
  duration: { count: 1, unit: 'MONTH' },
  maxUses: 5,
  openFor: { count: 14, unit: 'DAY' },
};

const NOW = new Date('2026-12-24T12:00:00.000Z');

describe('/api/auth/plan-invitations', () => {
  const auth = useAuthApp();
  const { fake, post } = auth;
  let boss: string[];
  let away: boolean;
  /** What the api says of whoever is asked about. */
  let company: Omit<CompanyMembership, 'userId'> | undefined;
  let companiesOpen: boolean;

  beforeAll(async () => {
    const { id } = await auth.addUser('boss@example.com');
    fake.account.rows.find((row) => row.id === id)!.role = 'ADMIN';
    boss = cookiesOf(await auth.login('boss@example.com', PASSWORD));
  });

  beforeEach(() => {
    jest.useFakeTimers({ doNotFake: ['nextTick', 'setImmediate'], now: NOW });
    company = undefined;
    companiesOpen = true;
    away = false;
    // The api, which knows the companies and is told the plans
    jest.spyOn(globalThis, 'fetch').mockImplementation((url, init) => {
      if ((url as string).endsWith('/internal/company-memberships/open')) {
        return Promise.resolve(Response.json({ open: companiesOpen }));
      }
      if (!(url as string).endsWith('/internal/company-memberships')) {
        return Promise.resolve(new Response(null, { status: 204 }));
      }
      if (away) return Promise.resolve(new Response(null, { status: 503 }));
      const { userIds } = JSON.parse(init!.body as string) as {
        userIds: string[];
      };
      return Promise.resolve(
        Response.json(
          company ? userIds.map((userId) => ({ userId, ...company })) : [],
        ),
      );
    });
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  const admin = (
    method: 'get' | 'post' | 'delete',
    path = '',
    cookies = boss,
  ) =>
    request(auth.server())
      [method](`/api/auth/admin/plan-invitations${path}`)
      .set(
        'Cookie',
        cookies.map((cookie) => cookie.split(';')[0]),
      );
  const invite = async (offer: object = {}) =>
    (
      await admin('post')
        .send({ ...OFFER, ...offer })
        .expect(201)
    ).body as Invitation;
  const listed = async (id: string) =>
    (
      (await admin('get').expect(200)).body as { items: Invitation[] }
    ).items.find((item) => item.id === id);

  let people = 0;
  const person = async () => {
    const email = `person-${++people}@example.com`;
    const { id } = await auth.addUser(email);
    const cookies = cookiesOf(await auth.login(email, PASSWORD));
    return {
      id,
      cookies,
      accept: (code: string) =>
        post(`plan-invitations/${code}/accept`, {}, { cookies }),
    };
  };
  const look = (code: string, ip = '198.51.100.1') =>
    auth.get(`plan-invitations/${code}`).set('X-Forwarded-For', ip);

  it('shows the offer to anyone and gives the plan once a person', async () => {
    const { id, code } = await invite();
    expect((await look(code).expect(200)).body).toEqual({
      plan: 'PLUS',
      duration: { count: 1, unit: 'MONTH' },
      expiresAt: '2027-01-07T12:00:00.000Z',
      open: true,
    });
    await post(`plan-invitations/${code}/accept`).expect(401);

    const anna = await person();
    const { body } = await anna.accept(code).expect(200);
    expect(body).toEqual([
      { plan: 'PLUS', endsAt: '2027-01-24T12:00:00.000Z' },
    ]);

    const again = await anna.accept(code).expect(409);
    expect(again.body).toMatchObject({ code: 'INVITATION_USED' });
    expect(await listed(id)).toMatchObject({ uses: 1, revokedAt: null });
  });

  it('knows a person by their limits, so a new account gets no second use', async () => {
    const { code } = await invite();
    const first = await person();
    await first.accept(code).expect(200);
    const second = await person();
    fake.account.rows.find(({ id }) => id === second.id)!.limitsId = first.id;
    await second.accept(code).expect(409);
  });

  it.each([
    {
      name: 'the same plan goes on longer',
      held: [{ plan: 'PLUS', endsAt: '2027-03-01T00:00:00.000Z' }],
      now: [{ plan: 'PLUS', endsAt: '2027-04-01T00:00:00.000Z' }],
    },
    {
      name: 'a better one stays, the time comes after it',
      held: [{ plan: 'AI', endsAt: '2027-03-01T00:00:00.000Z' }],
      now: [
        { plan: 'AI', endsAt: '2027-03-01T00:00:00.000Z' },
        { plan: 'PLUS', endsAt: '2027-04-01T00:00:00.000Z' },
      ],
    },
    {
      name: 'one that ended counts for nothing',
      held: [{ plan: 'AI', endsAt: '2026-12-01T00:00:00.000Z' }],
      now: [{ plan: 'PLUS', endsAt: '2027-01-24T12:00:00.000Z' }],
    },
    {
      name: 'a lower one without an end stays under it',
      offer: { plan: 'AI' },
      held: [{ plan: 'PLUS', endsAt: null }],
      now: [
        { plan: 'AI', endsAt: '2027-01-24T12:00:00.000Z' },
        { plan: 'PLUS', endsAt: null },
      ],
    },
    {
      name: 'what was left of a lower one goes on after it',
      offer: { plan: 'AI', duration: { count: 10, unit: 'DAY' } },
      held: [
        { plan: 'AI', endsAt: '2027-03-01T00:00:00.000Z' },
        { plan: 'PLUS', endsAt: '2027-04-01T00:00:00.000Z' },
      ],
      now: [
        { plan: 'AI', endsAt: '2027-03-11T00:00:00.000Z' },
        { plan: 'PLUS', endsAt: '2027-04-11T00:00:00.000Z' },
      ],
    },
  ])('adds to what one has: $name', async ({ offer, held, now }) => {
    const { code } = await invite(offer);
    const { id, accept } = await person();
    for (const { plan, endsAt } of held) {
      await fake.accountPlan.create({
        data: { limitsId: id, plan, endsAt: endsAt && new Date(endsAt) },
      });
    }
    expect((await accept(code).expect(200)).body).toEqual(now);
  });

  it.each(['PLUS', 'AI'])(
    'spends no use on who has %s without an end',
    async (plan) => {
      const { id, code } = await invite();
      const { id: limitsId, accept } = await person();
      await fake.accountPlan.create({ data: { limitsId, plan, endsAt: null } });
      const { body } = await accept(code).expect(409);
      expect(body).toMatchObject({ code: 'NOTHING_TO_ADD' });
      expect(await listed(id)).toMatchObject({ uses: 0 });
    },
  );

  it('adds the plan of a company to those of the company alone', async () => {
    const { code } = await invite({ plan: 'COMPANY_25' });
    const { id, accept } = await person();
    // Without an end, and yet of no use to the company
    const rows = [
      { plan: 'AI', endsAt: null },
      { plan: 'COMPANY_25', endsAt: new Date('2027-03-01T00:00:00.000Z') },
    ];
    for (const row of rows) {
      await fake.accountPlan.create({ data: { limitsId: id, ...row } });
    }
    company = { company: 'Acme', owner: true };
    expect((await accept(code).expect(200)).body).toEqual([
      { plan: 'COMPANY_25', endsAt: '2027-04-01T00:00:00.000Z' },
    ]);
    expect(
      fake.accountPlan.rows.filter(({ limitsId }) => limitsId === id),
    ).toContainEqual(expect.objectContaining({ plan: 'AI', endsAt: null }));
  });

  it('gives the plan of a company to a person who may make one', async () => {
    const { code } = await invite({ plan: 'COMPANY_25' });
    const { id, accept } = await person();
    expect((await accept(code).expect(200)).body).toEqual([
      { plan: 'COMPANY_25', endsAt: '2027-01-24T12:00:00.000Z' },
    ]);
    expect(
      fake.accountPlan.rows.filter(({ limitsId }) => limitsId === id),
    ).toHaveLength(1);
  });

  it.each([
    ['COMPANY_25', undefined, 'COMPANIES_ONLY'],
    ['COMPANY_25', { company: 'Acme', owner: false }, 'OWNER_ONLY'],
    ['PLUS', { company: 'Acme', owner: true }, 'INDIVIDUALS_ONLY'],
  ])('spends no use of %s on %j', async (plan, whose, code) => {
    const invitation = await invite({ plan });
    const { accept } = await person();
    company = whose;
    companiesOpen = false;
    const { body } = await accept(invitation.code).expect(409);
    expect(body).toMatchObject({ code });
    expect(await listed(invitation.id)).toMatchObject({ uses: 0 });
  });

  it('makes no link for companies while they are off', async () => {
    companiesOpen = false;
    const offer = { ...OFFER, plan: 'COMPANY_25' };
    const { body } = await admin('post').send(offer).expect(409);
    expect(body).toMatchObject({ code: 'COMPANIES_ONLY' });
    await invite();
  });

  it.each([
    [
      'everyone it was for came',
      async ({ code }: Invitation) => {
        await (await person()).accept(code).expect(200);
      },
    ],
    [
      'it was stopped',
      async ({ id }: Invitation) => {
        await admin('delete', `/${id}`).expect(204);
        const { revokedAt } = (await listed(id))!;
        await admin('delete', `/${id}`).expect(204);
        expect(revokedAt).toEqual(expect.any(String));
      },
    ],
    [
      'its time is over',
      ({ id }: Invitation) => {
        fake.planInvitation.rows.find((row) => row.id === id)!.expiresAt = NOW;
        return Promise.resolve();
      },
    ],
  ])('is closed when %s', async (_, close) => {
    const invitation = await invite({ maxUses: 1 });
    await close(invitation);
    expect((await look(invitation.code).expect(200)).body).toMatchObject({
      open: false,
    });
    const late = await person();
    await late.accept(invitation.code).expect(410);
    expect(fake.accountPlan.rows.some((row) => row.limitsId === late.id)).toBe(
      false,
    );
  });

  it('tells why a link is of no use also while the api is away', async () => {
    const { id, code } = await invite();
    const { accept } = await person();
    await accept(code).expect(200);
    const late = await person();
    away = true;
    await late.accept(code).expect(503);
    expect(await listed(id)).toMatchObject({ uses: 1 });
    await accept(code).expect(409);
    await admin('delete', `/${id}`).expect(204);
    await late.accept(code).expect(410);
    await late.accept('unknown').expect(404);
  });

  it('knows no other code, and lets no address flood it', async () => {
    const { accept } = await person();
    await accept('unknown').expect(404);
    const ip = '198.51.100.2';
    for (let i = 0; i < INVITATION_VIEWS_PER_WINDOW; i++) {
      await look(`guess-${i}`, ip).expect(404);
    }
    await look('one-more', ip).expect(429);
  });

  it.each([
    ['an unknown plan', { plan: 'COMPANY_1' }],
    ['no duration', { duration: undefined }],
    ['nobody to use it', { maxUses: 0 }],
    ['a part of a person', { maxUses: 1.5 }],
    ['no end of the link', { openFor: undefined }],
  ])('makes none with %s', async (_, wrong) => {
    await admin('post')
      .send({ ...OFFER, ...wrong })
      .expect(400);
  });

  it('is made, listed and stopped by an admin only', async () => {
    const { id } = await invite();
    const { cookies } = await person();
    await admin('post', '', cookies).send(OFFER).expect(403);
    await admin('get', '', cookies).expect(403);
    await admin('delete', `/${id}`, cookies).expect(403);
    await admin('delete', '/unknown').expect(404);
  });
});
