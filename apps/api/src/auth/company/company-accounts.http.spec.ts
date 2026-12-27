import { PASSWORD, useAuthApp } from '../../../test/auth/auth-app';
import request from 'supertest';

describe('accounts of a company', () => {
  const calls: { method: string; path: string; claims: object }[] = [];
  let apiStatus = 204;
  let fetchMock: jest.SpiedFunction<typeof fetch>;

  beforeAll(() => {
    fetchMock = jest
      .spyOn(globalThis, 'fetch')
      .mockImplementation((url, init) => {
        const token = new Headers(init?.headers).get('Authorization')!;
        const [, claims] = token.split('.');
        calls.push({
          method: init!.method!,
          path: new URL(url as string).pathname,
          claims: JSON.parse(
            Buffer.from(claims, 'base64url').toString(),
          ) as object,
        });
        return Promise.resolve(new Response(null, { status: apiStatus }));
      });
  });
  afterAll(() => fetchMock.mockRestore());

  const auth = useAuthApp();
  const { fake } = auth;

  beforeEach(() => {
    calls.length = 0;
    apiStatus = 204;
  });

  let companies = 0;
  const newCompany = async () => {
    const n = ++companies;
    const ownerEmail = `owner-${n}@example.com`;
    const owner = await auth.addUser(ownerEmail);
    const id = `company-${n}`;
    await fake.company.create({ data: { id, ownerId: owner.id } });
    const addEmployee = async (name: string) => {
      const email = `${name}-${n}@example.com`;
      const user = await auth.addUser(email);
      const employeeId = `${name}-of-${n}`;
      Object.assign(rowOf(user.id), { companyId: id, employeeId });
      return { id: user.id, email, employeeId };
    };
    return { id, owner, ownerEmail, addEmployee };
  };
  const rowOf = (id: string) => fake.account.rows.find((row) => row.id === id)!;

  /** Requests other than POST from a signed-in device. */
  const send = async (
    email: string,
    method: 'get' | 'delete',
    path: string,
  ) => {
    const answer = await auth.login(email).expect(200);
    const cookies = answer.headers['set-cookie'] as unknown as string[];
    return request(auth.server())
      [method](`/api/auth/company/accounts${path}`)
      .set(
        'Cookie',
        cookies.map((cookie) => cookie.split(';')[0]),
      );
  };

  it('stay as they are for the employee', async () => {
    const company = await newCompany();
    const ada = await company.addEmployee('ada');
    const device = await auth.device(ada.email);

    const refused = [
      await device('delete-account', { password: PASSWORD }),
      await device('change-email', {
        newEmail: 'mine@example.com',
        currentPassword: PASSWORD,
      }),
      await device('confirm-email-change', { code: '123456' }),
    ];

    for (const { status, body } of refused) {
      expect(status).toBe(403);
      expect(body).toMatchObject({ code: 'COMPANY_ACCOUNT' });
    }
    expect(rowOf(ada.id)).toMatchObject({ email: ada.email, deletedAt: null });
  });

  it('say so to the employee, not to the owner', async () => {
    const company = await newCompany();
    const ada = await company.addEmployee('ada');
    const me = async (email: string) => {
      const answer = await auth.login(email).expect(200);
      const cookies = answer.headers['set-cookie'] as unknown as string[];
      const { body } = await auth
        .get('me')
        .set(
          'Cookie',
          cookies.map((cookie) => cookie.split(';')[0]),
        )
        .expect(200);
      return body as { ofCompany?: true };
    };

    expect(await me(ada.email)).toMatchObject({ ofCompany: true });
    expect(await me(company.ownerEmail)).not.toHaveProperty('ofCompany');
  });

  it('are listed for the owner of their company only', async () => {
    const company = await newCompany();
    const ada = await company.addEmployee('ada');
    const other = await newCompany();
    const listFor = async (email: string) =>
      ((await send(email, 'get', '')).body as { accounts: object[] }).accounts;

    expect(await listFor(company.ownerEmail)).toEqual([
      { employeeId: ada.employeeId, email: ada.email, active: true },
    ]);
    expect(await listFor(ada.email)).toEqual([]);
    expect(await listFor(other.ownerEmail)).toEqual([]);
  });

  it('are stopped by the owner', async () => {
    const company = await newCompany();
    const ada = await company.addEmployee('ada');
    const device = await auth.device(ada.email);
    const owner = await auth.device(company.ownerEmail);

    await owner(`company/accounts/${ada.employeeId}/deactivate`).expect(204);

    expect(calls).toEqual([
      {
        method: 'DELETE',
        path: '/internal/company-account',
        claims: expect.objectContaining({
          sub: ada.id,
          aud: 'company-account',
          organizationId: company.id,
          employeeId: ada.employeeId,
        }),
      },
    ]);
    await device('refresh').expect(401);
    // The access token is still valid
    const change = { currentPassword: PASSWORD, newPassword: 'Password715' };
    await device('change-password', change).expect(401);
    const { body } = await auth.login(ada.email).expect(403);
    expect(body).toMatchObject({ code: 'ACCOUNT_DEACTIVATED' });
    // Whoever does not know the password learns nothing
    await auth.login(ada.email, 'not-the-one').expect(401);
    expect((await send(company.ownerEmail, 'get', '')).body).toEqual({
      accounts: [
        { employeeId: ada.employeeId, email: ada.email, active: false },
      ],
      invitations: [],
    });
  });

  it('are not stopped when the api does not answer', async () => {
    const company = await newCompany();
    const ada = await company.addEmployee('ada');
    const owner = await auth.device(company.ownerEmail);
    apiStatus = 500;

    await owner(`company/accounts/${ada.employeeId}/deactivate`).expect(503);

    expect(rowOf(ada.id).deactivatedAt).toBeNull();
  });

  it('are deleted by the owner, and the email is free again', async () => {
    const company = await newCompany();
    const ada = await company.addEmployee('ada');
    const zoe = await company.addEmployee('zoe');

    const answer = await send(
      company.ownerEmail,
      'delete',
      `/${ada.employeeId}`,
    );

    expect(answer.status).toBe(204);
    expect(rowOf(ada.id)).toMatchObject({
      deletedAt: expect.any(Date),
      email: null,
      companyId: null,
      employeeId: null,
    });
    expect(rowOf(zoe.id).deletedAt).toBeNull();
    expect(calls).toMatchObject([
      {
        method: 'DELETE',
        path: '/internal/user-data',
        claims: { sub: ada.id },
      },
    ]);
    await auth
      .post('register', {
        name: 'Ada',
        email: ada.email,
        password: PASSWORD,
      })
      .expect(201);
  });

  it('are out of reach for everybody but the owner', async () => {
    const company = await newCompany();
    const ada = await company.addEmployee('ada');
    const zoe = await company.addEmployee('zoe');
    const other = await newCompany();
    const path = `/${ada.employeeId}`;

    for (const email of [zoe.email, ada.email, other.ownerEmail]) {
      expect((await send(email, 'delete', path)).status).toBe(404);
      const device = await auth.device(email);
      await device(`company/accounts${path}/deactivate`).expect(404);
    }
    expect(rowOf(ada.id)).toMatchObject({
      deletedAt: null,
      deactivatedAt: null,
    });
  });

  it('go with the account of the owner', async () => {
    const company = await newCompany();
    const ada = await company.addEmployee('ada');
    const zoe = await company.addEmployee('zoe');
    const stays = await (await newCompany()).addEmployee('stays');
    const owner = await auth.device(company.ownerEmail);

    await owner('delete-account', { password: PASSWORD }).expect(200);

    const gone = [ada.id, zoe.id, company.owner.id];
    for (const id of gone) {
      expect(rowOf(id)).toMatchObject({
        deletedAt: expect.any(Date),
        email: null,
      });
    }
    expect(rowOf(stays.id).deletedAt).toBeNull();
    expect(fake.company.rows.map(({ id }) => id)).not.toContain(company.id);
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(calls.map(({ claims }) => (claims as { sub: string }).sub)).toEqual(
      gone,
    );
    await auth.login(ada.email).expect(401);
  });
});
