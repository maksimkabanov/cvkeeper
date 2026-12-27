import request, { type Response } from 'supertest';

import { AccountPlansService } from '../../src/auth/plans/account-plans.service';
import { PlanInvitationsService } from '../../src/auth/plans/plan-invitations.service';
import { PrismaService } from '../../src/prisma.service';
import { cookiesOf, PASSWORD, useAuthApp, wrong } from './auth-app';

const AT_ONCE = 5;
const RUN = `e2e-${process.pid}-${Date.now()}`;

/**
 * What only a real Postgres can show: requests at the same moment and
 * transactions that fail. The rest is tested in `src` with a database in memory.
 */
describe('auth at the same moment (e2e)', () => {
  let fetchMock: jest.SpiedFunction<typeof fetch>;
  const prisma = new PrismaService();

  // The rest of the api, which is asked about companies
  beforeAll(() => {
    fetchMock = jest.spyOn(globalThis, 'fetch').mockImplementation((url) =>
      Promise.resolve(
        (url as string).endsWith('/internal/company-invitation')
          ? Response.json({
              organizationId: `${RUN}-company-${count}`,
              companyName: 'Acme',
              fullName: RUN,
              connected: true,
            })
          : (url as string).endsWith('/internal/company-memberships')
            ? Response.json([])
            : new Response(null, { status: 204 }),
      ),
    );
  });
  // Before `useAuthApp`, whose hook closes the connection
  afterAll(async () => {
    const users = await prisma.account.findMany({
      where: { name: RUN },
      select: { id: true },
    });
    const userId = { in: [...users.map(({ id }) => id), ...deleted] };
    await prisma.refreshToken.deleteMany({ where: { userId } });
    await prisma.emailCode.deleteMany({ where: { userId } });
    await prisma.planRequest.deleteMany({ where: { userId } });
    const limitsId = userId;
    await prisma.accountPlan.deleteMany({ where: { limitsId } });
    await prisma.accountPlansOrder.deleteMany({ where: { limitsId } });
    await prisma.planInvitationUse.deleteMany({ where: { limitsId } });
    await prisma.planInvitation.deleteMany({ where: { id: { in: invited } } });
    await prisma.user.deleteMany({ where: { id: userId } });
    const startsWith = RUN;
    await prisma.company.deleteMany({ where: { id: { startsWith } } });
    await prisma.companyInvitation.deleteMany({
      where: { companyId: { startsWith } },
    });
    await prisma.account.deleteMany({ where: { id: userId } });
    fetchMock.mockRestore();
  });

  const { app, post, codeFor, mailTo } = useAuthApp({
    override: (builder) =>
      builder.overrideProvider(PrismaService).useValue(prisma),
  });

  /** Accounts the tests delete: these lose their name. */
  const deleted: string[] = [];
  /** Invitations the tests make. */
  const invited: string[] = [];
  let count = 0;
  const newEmail = () => `${RUN}-${++count}@example.com`;

  const register = (email: string) =>
    post('register', { name: RUN, email, password: PASSWORD });
  /** A confirmed account, signed in: its first session. */
  const signUp = async (email: string) => {
    await register(email).expect(201);
    const answer = await post('verify-email', {
      email,
      code: codeFor(email),
    }).expect(200);
    return cookiesOf(answer);
  };
  const login = async (email: string) =>
    cookiesOf(await post('login', { email, password: PASSWORD }).expect(200));

  const atOnce = (send: (index: number) => PromiseLike<Response>) =>
    Promise.all(Array.from({ length: AT_ONCE }, (_, index) => send(index)));
  const statuses = (answers: Response[]) =>
    answers.map(({ status }) => status).sort();
  /** One request of all passed, the others got `refusal`. */
  const onlyOne = (passed: number, refusal: number) =>
    [passed, ...Array<number>(AT_ONCE - 1).fill(refusal)].sort();

  it('creates one account of an email, however it is written', async () => {
    const email = newEmail();

    const answers = await atOnce((index) =>
      register(index % 2 ? email.toUpperCase() : email),
    );

    expect(statuses(answers)).toEqual(onlyOne(201, 409));
    expect(mailTo(email)).toHaveLength(1);
  });

  it('starts one session with a code', async () => {
    const email = newEmail();
    await register(email).expect(201);
    const code = codeFor(email);

    const answers = await atOnce(() => post('verify-email', { email, code }));

    expect(statuses(answers)).toEqual(onlyOne(200, 400));
  });

  it('counts every wrong guess of a code', async () => {
    const email = newEmail();
    await register(email).expect(201);
    const code = codeFor(email);

    await atOnce(() => post('verify-email', { email, code: wrong(code) }));

    await post('verify-email', { email, code }).expect(400);
  });

  it('sends one code of a kind a minute', async () => {
    const email = newEmail();
    await signUp(email);
    const before = mailTo(email).length;

    const answers = await atOnce(() => post('forgot-password', { email }));

    expect(statuses(answers)).toEqual(Array(AT_ONCE).fill(200));
    expect(mailTo(email)).toHaveLength(before + 1);
  });

  it('renews a session once with a refresh token', async () => {
    const cookies = await signUp(newEmail());

    const answers = await atOnce(() => post('refresh', {}, { cookies }));

    expect(statuses(answers)).toEqual(onlyOne(201, 401));
  });

  it('changes nothing when the new email was taken since its code was sent', async () => {
    const email = newEmail();
    const taken = newEmail();
    const here = await signUp(email);
    const there = await login(email);
    await post(
      'change-email',
      { newEmail: taken, currentPassword: PASSWORD },
      { cookies: here },
    ).expect(200);
    const code = codeFor(taken);
    await register(taken).expect(201);

    await post('confirm-email-change', { code }, { cookies: here }).expect(409);

    await post('refresh', {}, { cookies: there }).expect(201);
    await login(email);
  });

  it('stores one request for a plan', async () => {
    const email = newEmail();
    const cookies = await signUp(email);

    const answers = await atOnce(() =>
      post('plan-requests', { plan: 'PLUS', source: 'ACCOUNT' }, { cookies }),
    );

    expect(statuses(answers)).toEqual(Array(AT_ONCE).fill(200));
    const { id: userId } = await prisma.account.findUniqueOrThrow({
      where: { email },
    });
    await expect(prisma.planRequest.count({ where: { userId } })).resolves.toBe(
      1,
    );
  });

  it('leaves an account with one of the plans given at once', async () => {
    const email = newEmail();
    await signUp(email);
    const { id } = await prisma.account.findUniqueOrThrow({ where: { email } });
    const plans = app().get(AccountPlansService);

    await Promise.all(
      Array.from({ length: AT_ONCE }, (_, index) =>
        plans.give(id, { plan: index % 2 ? 'AI' : 'PLUS' }),
      ),
    );

    const where = { limitsId: id };
    await expect(prisma.accountPlan.count({ where })).resolves.toBe(1);
    // For the previous release, should it run again
    await expect(
      prisma.accountPlansOrder.findUnique({ where }),
    ).resolves.toMatchObject({ version: AT_ONCE, confirmed: false });
  });

  it('lets no more people accept an invitation than it is for', async () => {
    const { id, code } = await app()
      .get(PlanInvitationsService)
      .add({
        plan: 'PLUS',
        duration: { count: 1, unit: 'MONTH' },
        maxUses: 3,
        openFor: { count: 1, unit: 'DAY' },
      });
    invited.push(id);
    const people: string[][] = [];
    for (let i = 0; i < AT_ONCE; i++) people.push(await signUp(newEmail()));

    const answers = await atOnce((index) =>
      post(`plan-invitations/${code}/accept`, {}, { cookies: people[index] }),
    );

    expect(statuses(answers)).toEqual([200, 200, 200, 410, 410]);
    const where = { invitationId: id };
    await expect(prisma.planInvitationUse.count({ where })).resolves.toBe(3);
  });

  it('gives a person who accepts many times at once one use', async () => {
    const { id, code } = await app()
      .get(PlanInvitationsService)
      .add({
        plan: 'PLUS',
        duration: { count: 1, unit: 'MONTH' },
        maxUses: AT_ONCE,
        openFor: { count: 1, unit: 'DAY' },
      });
    invited.push(id);
    const cookies = await signUp(newEmail());

    const answers = await atOnce(() =>
      post(`plan-invitations/${code}/accept`, {}, { cookies }),
    );

    expect(statuses(answers)).toEqual(onlyOne(200, 409));
    await expect(
      prisma.planInvitation.findUnique({ where: { id } }),
    ).resolves.toMatchObject({ uses: 1 });
  });

  describe('an invitation to a company', () => {
    const newGuest = async () => {
      const owner = newEmail();
      return {
        owner,
        cookies: await signUp(owner),
        email: newEmail(),
        employeeId: `${RUN}-employee-${count}`,
      };
    };
    const invite = async (
      guest?: Omit<Awaited<ReturnType<typeof newGuest>>, 'owner'>,
    ) => {
      const { cookies, email, employeeId } = guest ?? (await newGuest());
      await post(
        'company/invitations',
        { employeeId, email },
        { cookies },
      ).expect(204);
      const [, code] = /\/join#([\w-]+)/.exec(mailTo(email).at(-1)!.text)!;
      const accept = () =>
        post('company-invitations/accept', { code, password: PASSWORD });
      return { cookies, email, employeeId, accept };
    };
    const remove = (employeeId: string, cookies: string[]) =>
      request(app().getHttpServer())
        .delete(`/api/auth/company/accounts/${employeeId}`)
        .set(
          'Cookie',
          cookies.map((cookie) => cookie.split(';')[0]),
        );

    it('makes one account of many clicks', async () => {
      const { employeeId, accept } = await invite();

      const answers = await atOnce(accept);

      expect(answers.filter(({ status }) => status === 200)).toHaveLength(1);
      expect(answers.every(({ status }) => [200, 410].includes(status))).toBe(
        true,
      );
      expect(await prisma.account.findMany({ where: { employeeId } })).toEqual([
        expect.objectContaining({ deactivatedAt: null }),
      ]);
    });

    it('leaves no account of an employee deleted at the same moment', async () => {
      for (let round = 0; round < AT_ONCE; round++) {
        const { cookies, employeeId, accept } = await invite();

        const [accepted, gone] = await Promise.all([
          accept(),
          remove(employeeId, cookies),
        ]);

        expect(gone.status).toBe(204);
        expect([200, 401, 410]).toContain(accepted.status);
        expect(await prisma.account.count({ where: { employeeId } })).toBe(0);
        deleted.push(employeeId);
      }
    });

    it('lets a stopped account in or deletes it, both at the same moment', async () => {
      for (let round = 0; round < AT_ONCE; round++) {
        const { cookies, employeeId, email, accept } = await invite();
        await accept().expect(200);
        const path = `company/accounts/${employeeId}/deactivate`;
        await post(path, {}, { cookies }).expect(204);
        await prisma.companyInvitation.updateMany({
          where: { employeeId },
          data: { createdAt: new Date(0) },
        });
        const again = await invite({ cookies, employeeId, email });

        const [accepted, gone] = await Promise.all([
          again.accept(),
          remove(employeeId, cookies),
        ]);

        expect(gone.status).toBe(204);
        expect([200, 401, 410]).toContain(accepted.status);
        deleted.push(employeeId);
      }
    });

    it('is refused for now while another change of the company hangs', async () => {
      const { cookies, employeeId, accept } = await invite();
      let release = () => {};
      const released = new Promise<void>((resolve) => (release = resolve));
      let holding: Promise<void> | undefined;
      await new Promise<void>((locked) => {
        holding = prisma.$transaction(
          async (tx) => {
            await tx.$queryRaw`SELECT "id" FROM "Company" WHERE "id" LIKE ${`${RUN}%`} FOR UPDATE`;
            locked();
            await released;
          },
          { timeout: 20_000 },
        );
      });

      await accept().expect(503);

      release();
      await holding;
      await accept().expect(200);
      await remove(employeeId, cookies).expect(204);
      deleted.push(employeeId);
    });

    it('leaves no account behind when the owner goes', async () => {
      for (let round = 0; round < AT_ONCE; round++) {
        const guest = await newGuest();
        const { cookies, employeeId, accept } = await invite(guest);
        const { id: ownerId } = await prisma.account.findUniqueOrThrow({
          where: { email: guest.owner },
        });

        const [accepted, gone] = await Promise.all([
          accept(),
          post('delete-account', { password: PASSWORD }, { cookies }),
        ]);

        expect(gone.status).toBe(200);
        expect([200, 401, 410]).toContain(accepted.status);
        expect(await prisma.account.count({ where: { employeeId } })).toBe(0);
        deleted.push(ownerId, employeeId);
      }
    });
  });

  it('deletes an account once, and lets its email sign up again', async () => {
    const email = newEmail();
    const cookies = await signUp(email);
    const { id } = await prisma.account.findUniqueOrThrow({ where: { email } });
    deleted.push(id);

    const answers = await atOnce(() =>
      post('delete-account', { password: PASSWORD }, { cookies }),
    );

    // Those that come after the deletion find no account
    expect(statuses(answers)[0]).toBe(200);
    expect(answers.filter(({ status }) => status >= 500)).toEqual([]);
    await post('refresh', {}, { cookies }).expect(401);
    await signUp(email);
    // The new account goes on with the limits of the old one
    await expect(
      prisma.account.findUniqueOrThrow({ where: { email } }),
    ).resolves.toMatchObject({ limitsId: id });
  });
});
