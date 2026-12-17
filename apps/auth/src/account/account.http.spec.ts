import { PASSWORD, useAuthApp } from '../../test/auth-app';
import { CREDENTIAL_ATTEMPTS_PER_WINDOW } from '../rate-limits';
import { AccountDeliveryService } from './account-delivery.service';

describe('POST /api/auth/delete-account', () => {
  const deliver = jest.fn().mockResolvedValue(undefined);
  const auth = useAuthApp({
    override: (builder) =>
      builder.overrideProvider(AccountDeliveryService).useValue({ deliver }),
  });
  const { fake } = auth;

  beforeEach(() => deliver.mockClear());

  const signedIn = async (email: string) => {
    const { id } = await auth.addUser(email);
    return { id, post: await auth.device(email) };
  };

  it('deletes the user, their tokens and codes, and nobody else', async () => {
    const user = await signedIn('gone@example.com');
    const other = await signedIn('stays@example.com');
    await fake.emailCode.create({ data: { userId: user.id } });

    const answer = await user
      .post('delete-account', { password: PASSWORD })
      .expect(200);

    expect(answer.body).toEqual({ success: true });
    expect(String(answer.headers['set-cookie'])).toMatch(
      /access_token=;.*refresh_token=;/,
    );
    expect(fake.user.rows.map((row) => row.id)).toEqual([other.id]);
    expect(fake.refreshToken.rows.map((row) => row.userId)).toEqual([other.id]);
    expect(fake.emailCode.rows).toEqual([]);
    expect(fake.accountDeletion.rows).toEqual([
      expect.objectContaining({ userId: user.id }),
    ]);
    expect(deliver).toHaveBeenCalledWith(user.id);

    // The old cookies are worth nothing any more
    await user.post('refresh').expect(401);
    await user.post('delete-account', { password: PASSWORD }).expect(401);
  });

  it('answers 403 to a wrong password and deletes nothing', async () => {
    const user = await signedIn('careful@example.com');
    await user.post('delete-account', { password: 'not-it' }).expect(403);

    expect(fake.user.rows.some((row) => row.id === user.id)).toBe(true);
    expect(deliver).not.toHaveBeenCalled();
  });

  it('needs a session and a password', async () => {
    await auth.post('delete-account', { password: PASSWORD }).expect(401);
    const user = await signedIn('blank@example.com');
    await user.post('delete-account').expect(400);
  });

  it('limits password guessing', async () => {
    const user = await signedIn('guessed@example.com');
    for (let i = 0; i < CREDENTIAL_ATTEMPTS_PER_WINDOW; i++) {
      await user.post('delete-account', { password: 'guess' }).expect(403);
    }
    await user.post('delete-account', { password: PASSWORD }).expect(429);
  });
});
