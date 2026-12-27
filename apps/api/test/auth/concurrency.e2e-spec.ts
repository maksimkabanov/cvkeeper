import request, { type Response } from 'supertest';

import { lockCompany } from '../../src/access/membership';
import { GoogleSignInService } from '../../src/auth/google/google-sign-in.service';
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
  const prisma = new PrismaService();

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
    await prisma.planInvitationUse.deleteMany({ where: { limitsId } });
    await prisma.planInvitation.deleteMany({ where: { id: { in: invited } } });
    const startsWith = RUN;
    await prisma.employee.deleteMany({
      where: { organizationId: { startsWith } },
    });
    await prisma.organizationManager.deleteMany({
      where: { organizationId: { startsWith } },
    });
    await prisma.user.deleteMany({
      where: {
        OR: [{ id: userId }, { organizationId: { startsWith } }],
      },
    });
    await prisma.organization.deleteMany({ where: { id: { startsWith } } });
    await prisma.companyInvitation.deleteMany({
      where: { companyId: { startsWith } },
    });
    await prisma.account.deleteMany({ where: { id: userId } });
  });

  const { app, post, codeFor, mailTo } = useAuthApp({
    env: { COMPANIES_ENABLED: 'true' },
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

  it('makes one account of a person who comes from Google', async () => {
    const email = newEmail();
    const identity = { sub: email, email, name: RUN, ownsMailbox: true };
    const google = app().get(GoogleSignInService);

    const sessions = await Promise.all(
      Array.from({ length: AT_ONCE }, () => google.signIn(identity, false)),
    );

    expect(new Set(sessions.map(({ user }) => user.id)).size).toBe(1);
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
      const cookies = await signUp(owner);
      const { id: userId } = await prisma.account.findUniqueOrThrow({
        where: { email: owner },
      });
      const email = newEmail();
      const organizationId = `${RUN}-company-${count}`;
      const employeeId = `${RUN}-employee-${count}`;
      await prisma.organization.create({
        data: {
          id: organizationId,
          name: 'Acme',
          limitsId: userId,
          employees: { create: { id: employeeId, fullName: RUN } },
        },
      });
      await prisma.user.upsert({
        where: { id: userId },
        create: { id: userId, organizationId },
        update: { organizationId },
      });
      await prisma.organizationManager.create({
        data: { userId, organizationId, role: 'OWNER' },
      });
      return { owner, cookies, email, employeeId };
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
    /** The account, the user and the employee, which change together. */
    const stateOf = async (employeeId: string) => {
      const [account, user, employee] = await Promise.all([
        prisma.account.count({ where: { employeeId, deletedAt: null } }),
        prisma.user.count({ where: { id: employeeId, deletedAt: null } }),
        prisma.employee.findUnique({ where: { id: employeeId } }),
      ]);
      return { account, user, employee: employee && employee.userId !== null };
    };
    const GONE = { account: 0, user: 0, employee: null };
    const LET_IN = { account: 1, user: 1, employee: true };
    const NEVER_IN = { account: 0, user: 0, employee: false };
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

    it('deletes all of an account opened at the same moment, or nothing', async () => {
      for (let round = 0; round < AT_ONCE; round++) {
        const { cookies, employeeId, accept } = await invite();

        const [accepted, gone] = await Promise.all([
          accept(),
          remove(employeeId, cookies),
        ]);

        // The deletion comes first and finds no account, or takes it along
        expect([204, 404]).toContain(gone.status);
        expect([200, 401]).toContain(accepted.status);
        expect(await stateOf(employeeId)).toEqual(
          gone.status === 204 ? GONE : LET_IN,
        );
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

    it('leaves nothing of an account the api cannot connect', async () => {
      const { employeeId, email, accept } = await invite();
      await prisma.employee.delete({ where: { id: employeeId } });

      await accept().expect(410);

      expect(await prisma.account.count({ where: { email } })).toBe(0);
      expect(await prisma.user.count({ where: { id: employeeId } })).toBe(0);
      await expect(
        prisma.companyInvitation.findFirst({ where: { email } }),
      ).resolves.toMatchObject({ acceptedAt: null });
    });

    it('goes on when the email was taken only for a while', async () => {
      const { employeeId, email, accept } = await invite();
      await register(email).expect(201);

      const { body } = await accept().expect(409);

      expect(body).toMatchObject({ code: 'EMAIL_TAKEN' });
      expect(await stateOf(employeeId)).toEqual(NEVER_IN);
      const { id: userId } = await prisma.account.findUniqueOrThrow({
        where: { email },
      });
      await prisma.emailCode.deleteMany({ where: { userId } });
      await prisma.account.delete({ where: { id: userId } });
      await accept().expect(200);
      expect(await stateOf(employeeId)).toEqual(LET_IN);
      deleted.push(employeeId);
    });

    it('waits for a longer change of the company', async () => {
      const { cookies, employeeId, accept } = await invite();
      const { companyId } = await prisma.companyInvitation.findFirstOrThrow({
        where: { employeeId },
      });
      /** Runs `work` while another request holds the company longer than a transaction lasts by default. */
      const whileHeld = async (work: () => PromiseLike<Response>) => {
        let locked = () => {};
        const holds = new Promise<void>((resolve) => (locked = resolve));
        const holding = prisma.$transaction(
          async (tx) => {
            await lockCompany(tx, companyId);
            locked();
            await new Promise((resolve) => setTimeout(resolve, 5_500));
          },
          { timeout: 10_000 },
        );
        await holds;
        const [answer] = await Promise.all([work(), holding]);
        return answer.status;
      };

      expect(await whileHeld(accept)).toBe(200);
      const path = `company/accounts/${employeeId}/deactivate`;
      expect(await whileHeld(() => post(path, {}, { cookies }))).toBe(204);
      deleted.push(employeeId);
    }, 20_000);

    it('stops an account in both places or in none', async () => {
      const { cookies, employeeId, accept } = await invite();
      await accept().expect(200);
      const path = `company/accounts/${employeeId}/deactivate`;

      const answers = await atOnce(() => post(path, {}, { cookies }));

      expect(statuses(answers)).toEqual(Array(AT_ONCE).fill(204));
      const where = { id: employeeId };
      const [account, user] = await Promise.all([
        prisma.account.findUniqueOrThrow({ where }),
        prisma.user.findUniqueOrThrow({ where }),
      ]);
      expect(account.deactivatedAt).not.toBeNull();
      expect(user.deactivatedAt).not.toBeNull();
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
        expect(await stateOf(employeeId)).toEqual(GONE);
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
