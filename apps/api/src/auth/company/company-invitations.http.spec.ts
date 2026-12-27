import request from 'supertest';

import { cookiesOf, PASSWORD, useAuthApp } from '../../../test/auth/auth-app';
import { hashEmail } from '../email-hash';
import { MailVia } from '../mail/mail.service';
import {
  INVITATIONS_A_DAY,
  INVITATIONS_TO_EMAIL_A_DAY,
} from './company-invitations.service';

const ACCOUNT = '/internal/company-account';
const INVITATION = '/internal/company-invitation';
const DAY_MS = 24 * 60 * 60 * 1000;

describe('invitations to a company', () => {
  const calls: { method: string; path: string; claims: object }[] = [];
  /** What the api answers, by "METHOD path", when not what it should. */
  const answers = new Map<string, () => number | Promise<number>>();
  let fetchMock: jest.SpiedFunction<typeof fetch>;

  beforeAll(() => {
    fetchMock = jest
      .spyOn(globalThis, 'fetch')
      .mockImplementation(async (url, init) => {
        const token = new Headers(init?.headers).get('Authorization')!;
        const claims = JSON.parse(
          Buffer.from(token.split('.')[1], 'base64url').toString(),
        ) as { sub: string };
        const method = init!.method!;
        const path = new URL(url as string).pathname;
        calls.push({ method, path, claims });
        const status = await answers.get(`${method} ${path}`)?.();
        if (status) return new Response(null, { status });
        if (path !== INVITATION) return new Response(null, { status: 204 });
        const organizationId = organizations.get(claims.sub);
        if (!organizationId) return new Response(null, { status: 404 });
        return Response.json({
          organizationId,
          companyName: 'Acme',
          fullName: 'Ada',
          connected: connected.has(claims.sub),
        });
      });
  });
  afterAll(() => fetchMock.mockRestore());

  const auth = useAuthApp({ env: { SITE_URL: 'http://localhost:8000/' } });
  const { fake } = auth;
  /** The companies of `api`, by their owner. */
  const organizations = new Map<string, string>();
  /** Owners whose employee has an account in `api`. */
  const connected = new Set<string>();

  beforeEach(() => {
    calls.length = 0;
    answers.clear();
  });

  let count = 0;
  const newOwner = async () => {
    const n = ++count;
    const email = `boss-${n}@example.com`;
    const { id } = await auth.addUser(email);
    organizations.set(id, `org-${n}`);
    const post = await auth.device(email);
    const cookies = cookiesOf(await auth.login(email));
    const call = (method: 'get' | 'delete', path: string) =>
      request(auth.server())
        [method](`/api/auth/company/${path}`)
        .set(
          'Cookie',
          cookies.map((cookie) => cookie.split(';')[0]),
        );
    return {
      id,
      post,
      organizationId: `org-${n}`,
      employeeId: `employee-${n}`,
      guest: `ada-${n}@example.com`,
      cancel: (employeeId: string) =>
        call('delete', `invitations/${employeeId}`),
      remove: (employeeId: string) => call('delete', `accounts/${employeeId}`),
      list: async () =>
        (await call('get', 'accounts').expect(200)).body as {
          accounts: object[];
          invitations: object[];
        },
    };
  };
  type Owner = Awaited<ReturnType<typeof newOwner>>;

  const send = (
    { post, employeeId, guest }: Owner,
    email = guest,
    employee = employeeId,
  ) => post('company/invitations', { employeeId: employee, email });
  const codeFor = (email: string) =>
    /\/workplace\/join#([\w-]+)/.exec(
      auth.mailTo(email).at(-1)?.text ?? '',
    )![1];
  const invite = async (owner: Owner) => {
    await send(owner).expect(204);
    return codeFor(owner.guest);
  };
  const find = (code: string) =>
    auth.post('company-invitations/find', { code });
  const accept = (code: string, password = 'Password715') =>
    auth.post('company-invitations/accept', { code, password });
  const accountOf = (email: string) =>
    fake.account.rows.find((row) => row.email === email);
  /** Makes everything sent so far older. */
  const pass = (ms: number) => {
    for (const row of fake.companyInvitation.rows) {
      for (const key of ['createdAt', 'expiresAt']) {
        row[key] = new Date((row[key] as Date).getTime() - ms);
      }
    }
  };

  it('make an account of the company and sign in to it', async () => {
    const owner = await newOwner();
    const code = await invite(owner);
    const [mail] = auth.mailTo(owner.guest);
    expect(mail.via).toBe(MailVia.OWN);
    expect(mail.html).toContain(`http://localhost:8000/workplace/join#${code}`);
    // Names are texts of users, and the HTML does not escape them
    expect(mail.html + mail.text).not.toMatch(/Acme|Ada/);
    expect(JSON.stringify(fake.companyInvitation.rows)).not.toContain(code);

    const { body } = await find(code).expect(200);
    expect(body).toEqual({
      companyName: 'Acme',
      name: 'Ada',
      email: owner.guest,
      expiresAt: expect.any(String),
      returning: false,
    });
    expect(accountOf(owner.guest)).toBeUndefined();
    expect(await owner.list()).toMatchObject({
      accounts: [],
      invitations: [{ employeeId: owner.employeeId, email: owner.guest }],
    });

    const answer = await accept(code).expect(200);
    expect(answer.body).toMatchObject({
      user: { name: 'Ada', email: owner.guest },
    });
    expect(cookiesOf(answer)).toHaveLength(2);
    const account = accountOf(owner.guest)!;
    expect(calls.at(-1)).toEqual({
      method: 'PUT',
      path: ACCOUNT,
      claims: expect.objectContaining({
        sub: account.id,
        organizationId: owner.organizationId,
        employeeId: owner.employeeId,
      }),
    });
    await auth.login(owner.guest, 'Password715').expect(200);
    expect(await owner.list()).toEqual({
      accounts: [
        { employeeId: owner.employeeId, email: owner.guest, active: true },
      ],
      invitations: [],
    });
    // Once
    await find(code).expect(410);
    await accept(code).expect(410);
  });

  it('are sent only by the owner of the company of the employee', async () => {
    const owner = await newOwner();
    await auth.addUser('nobody@example.com');
    const device = await auth.device('nobody@example.com');
    await device('company/invitations', {
      employeeId: owner.employeeId,
      email: owner.guest,
    }).expect(404);
    await auth
      .post('company/invitations', { employeeId: 'e', email: owner.guest })
      .expect(401);
    answers.set(`POST ${INVITATION}`, () => 500);
    await send(owner).expect(503);
    expect(auth.mailTo(owner.guest)).toHaveLength(0);
  });

  it('are refused when the email has an account, on sending and accepting', async () => {
    const owner = await newOwner();
    await auth.addUser(`taken-${owner.id}@example.com`);
    const refused = await send(owner, `Taken-${owner.id}@example.com`);
    expect(refused.status).toBe(409);
    expect(refused.body).toEqual({
      statusCode: 409,
      message: 'The email is in use',
      code: 'EMAIL_TAKEN',
    });

    // A corrected email needs no waiting, but each question counts
    const code = await invite(owner);
    expect(
      fake.companyInvitation.rows.filter(
        ({ limitsId }) => limitsId === owner.id,
      ),
    ).toHaveLength(2);
    await auth.addUser(owner.guest);
    const { body } = await accept(code).expect(409);
    expect(body).toMatchObject({ code: 'EMAIL_TAKEN' });
    expect(calls.some(({ path }) => path === ACCOUNT)).toBe(false);
  });

  it('refuse a password over 72 bytes, and the link goes on', async () => {
    const owner = await newOwner();
    const code = await invite(owner);
    await accept(code, 'x'.repeat(73)).expect(400);
    await accept(code).expect(200);
  });

  it('let a stopped account in again with a new password', async () => {
    const owner = await newOwner();
    await accept(await invite(owner)).expect(200);
    const { id } = accountOf(owner.guest)!;
    pass(60_000);
    expect((await send(owner).expect(409)).body).toMatchObject({
      code: 'HAS_ACCOUNT',
    });
    await owner
      .post(`company/accounts/${owner.employeeId}/deactivate`)
      .expect(204);

    const other = await send(owner, `new-${owner.guest}`).expect(409);
    expect(other.body).toMatchObject({ code: 'OTHER_EMAIL' });
    const code = await invite(owner);
    expect((await find(code)).body).toMatchObject({ returning: true });
    await accept(code, 'Password936').expect(200);

    expect(accountOf(owner.guest)).toMatchObject({ id, deactivatedAt: null });
    await auth.login(owner.guest, 'Password936').expect(200);
  });

  it.each([
    [500, 503],
    [404, 410],
  ])(
    'leave no account when the api answers %i, and go on after it',
    async (status, answer) => {
      const owner = await newOwner();
      const code = await invite(owner);
      answers.set(`PUT ${ACCOUNT}`, () => status);

      await accept(code).expect(answer);

      expect(accountOf(owner.guest)).toBeUndefined();
      // It may have done it before it failed
      expect(calls.at(-1)).toMatchObject({ method: 'DELETE', path: ACCOUNT });
      answers.clear();
      expect((await find(code)).body).toMatchObject({ returning: false });
      await accept(code).expect(200);
      await auth.login(owner.guest, 'Password715').expect(200);
    },
  );

  it('stop the account in the api when the email is taken meanwhile', async () => {
    const owner = await newOwner();
    const code = await invite(owner);
    answers.set(`PUT ${ACCOUNT}`, async () => {
      await auth.addUser(owner.guest);
      return 0;
    });

    const { body } = await accept(code).expect(409);

    expect(body).toMatchObject({ code: 'EMAIL_TAKEN' });
    expect(calls.at(-1)).toMatchObject({
      method: 'DELETE',
      path: ACCOUNT,
      claims: { sub: owner.employeeId },
    });
  });

  it('let the owner delete an employee whose account was not finished', async () => {
    const owner = await newOwner();
    await owner.remove(owner.employeeId).expect(404);
    connected.add(owner.id);

    const code = await invite(owner);

    await owner.remove(owner.employeeId).expect(204);

    await accept(code).expect(410);
    expect((await owner.list()).invitations).toEqual([]);
    expect(fake.user.rows).toContainEqual(
      expect.objectContaining({
        id: owner.employeeId,
        deletedAt: expect.any(Date),
      }),
    );
    await (await newOwner()).remove(owner.employeeId).expect(404);
  });

  it('stop working once cancelled, replaced or a week old', async () => {
    const owner = await newOwner();
    const first = await invite(owner);
    await send(owner).expect(429);
    pass(60_000);
    const second = await invite(owner);
    await find(first).expect(410);
    await accept(first).expect(410);
    // Nobody else cancels it
    await (await newOwner()).cancel(owner.employeeId).expect(204);
    await find(second).expect(200);
    await owner.cancel(owner.employeeId).expect(204);
    await accept(second).expect(410);

    const last = await newOwner();
    const old = await invite(last);
    pass(7 * DAY_MS);
    await accept(old).expect(410);
    expect((await last.list()).invitations).toEqual([]);
    await find('unknown').expect(404);
  });

  it('are limited by company and by address', async () => {
    const owner = await newOwner();
    const add = (times: number, data: object) =>
      fake.companyInvitation.createMany({
        data: Array.from({ length: times }, (_, n) => ({
          codeHash: `${owner.id}-${n}-${JSON.stringify(data)}`,
          expiresAt: new Date(),
          ...data,
        })),
      });
    await add(INVITATIONS_TO_EMAIL_A_DAY, {
      emailHash: hashEmail(owner.guest),
    });
    const { body } = await send(owner).expect(429);
    expect(body).toMatchObject({
      code: 'LIMIT_REACHED',
      metric: 'invitations',
      limit: INVITATIONS_TO_EMAIL_A_DAY,
    });

    await add(INVITATIONS_A_DAY - 1, { limitsId: owner.id });
    await send(owner, `a-${owner.guest}`, 'a').expect(204);
    await send(owner, `b-${owner.guest}`, 'b').expect(429);
    pass(DAY_MS);
    await send(owner, `b-${owner.guest}`, 'b').expect(204);
  });

  it('forget the person with the account and with the company', async () => {
    const owner = await newOwner();
    await accept(await invite(owner)).expect(200);
    await send(owner, `zoe-${owner.guest}`, 'zoe').expect(204);
    const open = codeFor(`zoe-${owner.guest}`);
    const kept = () => JSON.stringify(fake.companyInvitation.rows);

    await owner.remove(owner.employeeId).expect(204);
    expect(kept()).not.toContain(`"${owner.guest}"`);
    expect(kept()).toContain(`zoe-${owner.guest}`);

    await owner.post('delete-account', { password: PASSWORD }).expect(200);
    expect(kept()).not.toContain(owner.guest);
    // Else the limits would start anew
    expect(kept()).toContain(hashEmail(owner.guest));
    await accept(open).expect(410);
  });
});
