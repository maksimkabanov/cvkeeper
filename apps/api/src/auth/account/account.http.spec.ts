import { JwtService } from '@nestjs/jwt';
import type { Response } from 'supertest';

import { cookiesOf, PASSWORD, useAuthApp } from '../../../test/auth/auth-app';
import { CREDENTIAL_ATTEMPTS_PER_WINDOW } from '../rate-limits';
import { EmailCodePurpose } from '../email-codes/email-code.service';
import { AccountDeliveryService } from './account-delivery.service';

/** The `limitsId` claim of the access token an answer set. */
function limitsIdOf(answer: Response) {
  const cookie = cookiesOf(answer).find((c) => c.startsWith('access_token='));
  const token = cookie!.split(';')[0].slice('access_token='.length);
  return new JwtService({}).decode<{ limitsId: string }>(token).limitsId;
}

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

  it('deletes the account, its sessions and codes, and nobody else', async () => {
    const user = await signedIn('gone@example.com');
    const other = await signedIn('stays@example.com');
    await fake.emailCode.create({
      data: { userId: user.id, newEmail: 'next@example.com' },
    });
    for (const { id } of [user, other]) {
      await fake.planRequest.create({ data: { userId: id, plan: 'PLUS' } });
    }

    const answer = await user
      .post('delete-account', { password: PASSWORD })
      .expect(200);

    expect(answer.body).toEqual({ success: true });
    expect(String(answer.headers['set-cookie'])).toMatch(
      /access_token=;.*refresh_token=;/,
    );
    // Only the mark stays, to keep the limits it used
    expect(fake.account.rows.find((row) => row.id === user.id)).toMatchObject({
      deletedAt: expect.any(Date),
      name: '',
      email: null,
      passwordHash: null,
      emailHash: expect.stringMatching(/^[0-9a-f]{64}$/),
      limitsId: user.id,
    });
    expect(fake.account.rows.find((row) => row.id === other.id)).toMatchObject({
      email: 'stays@example.com',
      deletedAt: null,
    });
    expect(fake.refreshToken.rows.map((row) => row.userId)).toEqual([other.id]);
    expect(fake.planRequest.rows.map((row) => row.userId)).toEqual([other.id]);
    // Kept for the daily limits, but worth nothing
    expect(fake.emailCode.rows).toEqual([
      expect.objectContaining({
        userId: user.id,
        consumedAt: expect.any(Date),
        newEmail: null,
      }),
    ]);
    expect(fake.accountDeletion.rows).toEqual([
      expect.objectContaining({ userId: user.id }),
    ]);
    expect(deliver).toHaveBeenCalledWith(user.id);

    // The old cookies are worth nothing any more
    await user.post('refresh').expect(401);
    await user.post('delete-account', { password: PASSWORD }).expect(401);
    // Nor are the email and the password
    await auth.login('gone@example.com').expect(401);
    await auth.post('forgot-password', { email: 'gone@example.com' });
    expect(auth.mailTo('gone@example.com')).toEqual([]);
  });

  it('answers 403 to a wrong password and deletes nothing', async () => {
    const user = await signedIn('careful@example.com');
    await user.post('delete-account', { password: 'not-it' }).expect(403);

    expect(fake.account.rows.find((row) => row.id === user.id)).toMatchObject({
      email: 'careful@example.com',
      deletedAt: null,
    });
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

  describe('signing up again with the email of a deleted account', () => {
    const register = (email: string, password = 'Another-pass-4') =>
      auth.post('register', { name: 'New Name', email, password }).expect(201);
    const verify = async (email: string) =>
      auth
        .post('verify-email', { email, code: auth.codeFor(email) })
        .expect(200);
    const deleteAccount = async (email: string) => {
      const user = await signedIn(email);
      await user.post('delete-account', { password: PASSWORD }).expect(200);
      return user.id;
    };
    const rowOf = (email: string) =>
      fake.account.rows.find((row) => row.email === email)!;

    it('makes a new account that goes on with the old limits', async () => {
      const oldId = await deleteAccount('back@example.com');

      await register('back@example.com');
      const signedUp = await verify('back@example.com');

      const fresh = rowOf('back@example.com');
      expect(fresh.id).not.toBe(oldId);
      expect(fresh).toMatchObject({ name: 'New Name', limitsId: oldId });
      expect(signedUp.body.user).toEqual({
        id: fresh.id,
        name: 'New Name',
        email: 'back@example.com',
        emailVerified: expect.any(String),
        createdAt: expect.any(String),
        updatedAt: expect.any(String),
      });
      expect(limitsIdOf(signedUp)).toBe(oldId);
      await auth.login('back@example.com', 'Another-pass-4').expect(200);
    });

    it('keeps the limits of the first account over many deletions', async () => {
      const firstId = await deleteAccount('again@example.com');
      await register('again@example.com', PASSWORD);
      await verify('again@example.com');
      const secondId = rowOf('again@example.com').id;
      const second = await auth.device('again@example.com');
      await second('delete-account', { password: PASSWORD }).expect(200);

      await register('again@example.com');

      expect(secondId).not.toBe(firstId);
      expect(rowOf('again@example.com').limitsId).toBe(firstId);
    });

    it('keeps the block on sharing over a deletion', async () => {
      const blockedAt = new Date();
      await signedIn('blocked@example.com');
      rowOf('blocked@example.com').sharingBlockedAt = blockedAt;
      const old = await auth.device('blocked@example.com');
      await old('delete-account', { password: PASSWORD }).expect(200);

      await register('blocked@example.com');

      expect(rowOf('blocked@example.com').sharingBlockedAt).toEqual(blockedAt);
    });

    it('gives an email never deleted its own limits', async () => {
      await register('first-time@example.com');
      const signedUp = await verify('first-time@example.com');

      const fresh = rowOf('first-time@example.com');
      expect(fresh.limitsId).toBeNull();
      expect(limitsIdOf(signedUp)).toBe(fresh.id);
    });

    it('counts the codes of the deleted account in the daily limit', async () => {
      const oldId = await deleteAccount('codes@example.com');
      for (let i = 0; i < 10; i++) {
        await fake.emailCode.create({
          data: {
            userId: oldId,
            purpose: EmailCodePurpose.VERIFY_EMAIL,
            expiresAt: new Date(Date.now() + 60_000),
            createdAt: new Date(Date.now() - 3_600_000),
          },
        });
      }

      await register('codes@example.com');

      expect(auth.mailTo('codes@example.com')).toEqual([]);
    });
  });
});
