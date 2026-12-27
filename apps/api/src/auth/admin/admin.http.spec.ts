import request from 'supertest';

import { cookiesOf, PASSWORD, useAuthApp } from '../../../test/auth/auth-app';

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
        fake.account.rows.find((row) => row.id === user.id)!,
        {
          name,
          createdAt: new Date(start + index * 60_000),
        },
      );
    }
    // A deleted account keeps a row without name and email
    await fake.account.create({
      data: {
        name: '',
        email: null,
        deletedAt: new Date(),
        createdAt: new Date(start + 10 * 60_000),
      },
    });
    fake.account.rows.find((row) => row.email === 'boss@example.com')!.role =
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
      'features',
      'id',
      'name',
      'plans',
      'sharingBlockedAt',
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
    const row = fake.account.rows.find(
      (r) => r.email === 'former@example.com',
    )!;
    row.role = 'ADMIN';
    const former = await signedIn('former@example.com');
    await former().expect(200);

    row.role = 'USER';
    await former().expect(403);
  });
});

describe('POST /api/auth/admin/users/:id/reset-limits', () => {
  const auth = useAuthApp();
  const { fake } = auth;
  let userId: string;

  beforeAll(async () => {
    await auth.addUser('boss@example.com');
    fake.account.rows.find((row) => row.email === 'boss@example.com')!.role =
      'ADMIN';
    userId = (await auth.addUser('anna@example.com')).id;
  });

  /** One print counted for each of these, and whose are left. */
  const use = async (...ids: string[]) => {
    fake.usageCounter.rows.splice(0);
    for (const userId of ids) {
      await fake.usageCounter.create({ data: { userId, metric: 'prints' } });
    }
  };
  const used = () => fake.usageCounter.rows.map((row) => row.userId);

  const resetAs = async (email: string, id: string) =>
    (await auth.device(email))(`admin/users/${id}/reset-limits`);

  it('resets the limits of the account alone', async () => {
    await use(userId, 'somebody');
    expect((await resetAs('boss@example.com', userId)).status).toBe(204);
    expect(used()).toEqual(['somebody']);
  });

  it('resets the counters shared with a deleted account of the email', async () => {
    const { id } = await auth.addUser('again@example.com');
    fake.account.rows.find((row) => row.id === id)!.limitsId = 'first-id';
    await use('first-id');

    expect((await resetAs('boss@example.com', id)).status).toBe(204);
    expect(used()).toEqual([]);
  });

  it('knows neither a missing nor a deleted account', async () => {
    const deleted = await fake.account.create({
      data: { name: '', email: null, deletedAt: new Date() },
    });
    await use('nobody', deleted.id);
    for (const id of ['nobody', deleted.id]) {
      expect((await resetAs('boss@example.com', id)).status).toBe(404);
    }
    expect(used()).toHaveLength(2);
  });

  it('refuses everyone but an admin', async () => {
    await use(userId);
    expect((await resetAs('anna@example.com', userId)).status).toBe(403);
    await auth.post(`admin/users/${userId}/reset-limits`).expect(401);
    expect(used()).toEqual([userId]);
  });
});

describe('/api/auth/admin/users/:id/sharing-block', () => {
  const auth = useAuthApp();
  let userId: string;

  beforeAll(async () => {
    await auth.addUser('boss@example.com');
    auth.fake.account.rows.find(
      (row) => row.email === 'boss@example.com',
    )!.role = 'ADMIN';
    userId = (await auth.addUser('anna@example.com')).id;
  });

  /** Whom the rest of the api refuses links. */
  const blocked = () =>
    auth.fake.user.rows
      .filter((row) => row.sharingBlockedAt)
      .map(({ id }) => id);

  const as = async (email: string) => {
    const answer = await auth.login(email, PASSWORD).expect(200);
    const cookies = cookiesOf(answer).map((cookie) => cookie.split(';')[0]);
    const block = (method: 'put' | 'delete', id = userId) =>
      request(auth.server())
        [method](`/api/auth/admin/users/${id}/sharing-block`)
        .set('Cookie', cookies);
    const shownAsBlocked = async () => {
      const { body } = await request(auth.server())
        .get('/api/auth/admin/users?search=anna')
        .set('Cookie', cookies)
        .expect(200);
      return body.items[0].sharingBlockedAt !== null;
    };
    return { block, shownAsBlocked };
  };

  it('blocks the account and allows it again', async () => {
    const { block, shownAsBlocked } = await as('boss@example.com');

    await block('put').expect(204);
    expect(await shownAsBlocked()).toBe(true);
    expect(blocked()).toEqual([userId]);
    await block('delete').expect(204);
    expect(await shownAsBlocked()).toBe(false);
    expect(blocked()).toEqual([]);
  });

  it('blocks the deleted account of the same email too', async () => {
    const { block } = await as('boss@example.com');
    const { id } = await auth.addUser('again@example.com');
    auth.fake.account.rows.find((row) => row.id === id)!.limitsId = 'first-id';

    await block('put', id).expect(204);
    expect(blocked()).toEqual(['first-id', id]);
    await block('delete', id).expect(204);
  });

  it('refuses everyone but an admin, and an unknown account', async () => {
    const user = await as('anna@example.com');
    await user.block('put').expect(403);
    await user.block('delete').expect(403);
    const admin = await as('boss@example.com');
    await admin.block('put', 'nobody').expect(404);
    expect(blocked()).toEqual([]);
  });
});

type Answer = { features?: string[]; items: { features: string[] }[] };

describe('PUT /api/auth/admin/users/:id/features', () => {
  const auth = useAuthApp();
  let userId: string;

  beforeAll(async () => {
    await auth.addUser('boss@example.com');
    auth.fake.account.rows.find(
      (row) => row.email === 'boss@example.com',
    )!.role = 'ADMIN';
    userId = (await auth.addUser('anna@example.com')).id;
  });

  const as = async (email: string) => {
    const answer = await auth.login(email, PASSWORD).expect(200);
    const cookies = cookiesOf(answer).map((cookie) => cookie.split(';')[0]);
    const get = async (path: string) => {
      const { body } = await request(auth.server())
        .get(`/api/auth/${path}`)
        .set('Cookie', cookies)
        .expect(200);
      return body as Answer;
    };
    const set = (features: unknown, id = userId) =>
      request(auth.server())
        .put(`/api/auth/admin/users/${id}/features`)
        .set('Cookie', cookies)
        .send({ features });
    return { get, set };
  };

  it('gives a tool to the account and takes it away', async () => {
    const admin = await as('boss@example.com');
    const anna = await as('anna@example.com');
    const shown = async () =>
      (await admin.get('admin/users?search=anna')).items[0].features;
    expect(await anna.get('me')).not.toHaveProperty('features');

    await admin.set(['PROFILE_JSON']).expect(204);
    expect(await shown()).toEqual(['PROFILE_JSON']);
    expect((await anna.get('me')).features).toEqual(['PROFILE_JSON']);
    // Being an admin gives none
    expect(await admin.get('me')).not.toHaveProperty('features');

    await admin.set([]).expect(204);
    expect(await shown()).toEqual([]);
    expect(await anna.get('me')).not.toHaveProperty('features');
  });

  it.each([
    [['NONSENSE']],
    [['PROFILE_JSON', 'PROFILE_JSON']],
    ['PROFILE_JSON'],
  ])('refuses %j', async (features) => {
    const admin = await as('boss@example.com');
    await admin.set(features).expect(400);
  });

  it('refuses everyone but an admin, and an unknown account', async () => {
    const anna = await as('anna@example.com');
    await anna.set(['PROFILE_JSON']).expect(403);
    expect(await anna.get('me')).not.toHaveProperty('features');

    const admin = await as('boss@example.com');
    const deleted = await auth.fake.account.create({
      data: { name: '', email: null, deletedAt: new Date() },
    });
    for (const id of ['nobody', deleted.id]) {
      await admin.set(['PROFILE_JSON'], id).expect(404);
    }
  });
});
