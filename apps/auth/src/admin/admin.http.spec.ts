import request from 'supertest';

import { cookiesOf, PASSWORD, useAuthApp } from '../../test/auth-app';

describe('GET /api/auth/admin/users', () => {
  const auth = useAuthApp();
  const { fake } = auth;

  /** Signs in and returns a `get` of the admin routes with its cookies. */
  const signedIn = async (email: string) => {
    const answer = await auth.login(email, PASSWORD).expect(200);
    const cookies = cookiesOf(answer).map((cookie) => cookie.split(';')[0]);
    return (query = '') =>
      request(auth.server())
        .get(`/api/auth/admin/users${query}`)
        .set('Cookie', cookies);
  };

  let admin: Awaited<ReturnType<typeof signedIn>>;

  beforeAll(async () => {
    // Made one minute apart, oldest first, so the order is known
    const start = Date.UTC(2026, 0, 1);
    const accounts = [
      ['boss@example.com', 'Boss'],
      ['anna@example.com', 'Anna Smith'],
      ['ivan@mail.test', 'Ivan Petrov'],
      ['sara@example.com', 'Sara Annan'],
    ];
    for (const [index, [email, name]] of accounts.entries()) {
      const user = await auth.addUser(email);
      Object.assign(
        fake.user.rows.find((row) => row.id === user.id)!,
        {
          name,
          createdAt: new Date(start + index * 60_000),
        },
      );
    }
    // A deleted account keeps a row without name and email
    await fake.user.create({
      data: {
        name: '',
        email: null,
        deletedAt: new Date(),
        createdAt: new Date(start + 10 * 60_000),
      },
    });
    fake.user.rows.find((row) => row.email === 'boss@example.com')!.role =
      'ADMIN';
    admin = await signedIn('boss@example.com');
  });

  const emailsOf = (body: { items: { email: string }[] }) =>
    body.items.map((item) => item.email);

  it('lists the accounts that are not deleted, newest first', async () => {
    const { body } = await admin().expect(200);

    expect(body.total).toBe(4);
    expect(body.nextCursor).toBeNull();
    expect(emailsOf(body)).toEqual([
      'sara@example.com',
      'ivan@mail.test',
      'anna@example.com',
      'boss@example.com',
    ]);
    // Nothing but what the list shows
    expect(Object.keys(body.items[0]).sort()).toEqual([
      'createdAt',
      'email',
      'emailVerified',
      'id',
      'name',
    ]);
  });

  it('goes on page by page, with the total of every page', async () => {
    const first = (await admin('?limit=3').expect(200)).body;
    expect(emailsOf(first)).toHaveLength(3);
    expect(first.total).toBe(4);

    const second = (
      await admin(`?limit=3&cursor=${first.nextCursor}`).expect(200)
    ).body;
    expect(emailsOf(second)).toEqual(['boss@example.com']);
    expect(second.nextCursor).toBeNull();
    expect(second.total).toBe(4);
  });

  it('finds a part of the name or the email in any case', async () => {
    const byName = (await admin('?search=ANN').expect(200)).body;
    expect(emailsOf(byName)).toEqual(['sara@example.com', 'anna@example.com']);
    expect(byName.total).toBe(2);

    const byEmail = (await admin('?search=%20mail.test%20').expect(200)).body;
    expect(emailsOf(byEmail)).toEqual(['ivan@mail.test']);
    expect(byEmail.total).toBe(1);
  });

  it('refuses a malformed cursor or limit', async () => {
    await admin('?cursor=nonsense').expect(400);
    await admin('?limit=0').expect(400);
    await admin('?limit=101').expect(400);
  });

  it('refuses everyone but an admin', async () => {
    const user = await signedIn('anna@example.com');
    await user().expect(403);
    await request(auth.server()).get('/api/auth/admin/users').expect(401);
  });

  it('stops answering as soon as the role is taken away', async () => {
    await auth.addUser('former@example.com');
    const row = fake.user.rows.find((r) => r.email === 'former@example.com')!;
    row.role = 'ADMIN';
    const former = await signedIn('former@example.com');
    await former().expect(200);

    row.role = 'USER';
    await former().expect(403);
  });
});
