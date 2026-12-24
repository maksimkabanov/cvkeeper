import request from 'supertest';

import { cookiesOf, PASSWORD, useAuthApp } from '../../test/auth-app';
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

  beforeAll(async () => {
    const { id } = await auth.addUser('boss@example.com');
    fake.user.rows.find((row) => row.id === id)!.role = 'ADMIN';
    boss = cookiesOf(await auth.login('boss@example.com', PASSWORD));
  });

  beforeEach(() => {
    jest.useFakeTimers({ doNotFake: ['nextTick', 'setImmediate'], now: NOW });
    // The api, which is told the plans
    jest
      .spyOn(globalThis, 'fetch')
      .mockImplementation(() =>
        Promise.resolve(new Response(null, { status: 204 })),
      );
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
    fake.user.rows.find(({ id }) => id === second.id)!.limitsId = first.id;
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
    ['a plan of a company', { plan: 'COMPANY_25' }],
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
