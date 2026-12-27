import { EMAIL_CODES_PER_USER_A_DAY } from '../email-codes/email-code.service';
import { cookiesOf, PASSWORD, useAuthApp } from '../../../test/auth/auth-app';

describe('Email change', () => {
  const { fake, post, login, device, addUser, mailTo, codeFor, passCooldown } =
    useAuthApp();
  const to = (newEmail: string, currentPassword = PASSWORD) => ({
    newEmail,
    currentPassword,
  });
  const emailOf = async (id: string) =>
    (await fake.account.findUnique({ where: { id } }))?.email;

  it('changes the email only once the code from the new address is given', async () => {
    const user = await addUser('old@example.com');
    const here = await device('old@example.com', true);
    const there = await device('old@example.com');

    await here('change-email', to(' New@Example.com ')).expect(200);
    expect(await emailOf(user.id)).toBe('old@example.com');
    expect(mailTo('old@example.com')).toHaveLength(0);

    const answer = await here('confirm-email-change', {
      code: codeFor('new@example.com'),
    }).expect(200);

    const body = answer.body as { user: { email: string } };
    expect(body.user.email).toBe('new@example.com');
    expect(JSON.stringify(body)).not.toContain('passwordHash');
    // The old address is told
    expect(mailTo('old@example.com')).toHaveLength(1);

    // Other devices are out; this one goes on, still remembered
    await there('refresh').expect(401);
    for (const cookie of cookiesOf(answer)) expect(cookie).toContain('Max-Age');
    await here('refresh', {}, cookiesOf(answer)).expect(201);
    await login('old@example.com', PASSWORD).expect(401);
    await login('new@example.com', PASSWORD).expect(200);
  });

  it('refuses a wrong password, the same email and a taken one', async () => {
    await addUser('taken@example.com');
    await addUser('refused@example.com');
    const here = await device('refused@example.com');

    await here('change-email', to('taken@example.com', 'not-it')).expect(403);
    await here('change-email', to('Refused@example.com')).expect(400);
    await here('change-email', to('TAKEN@example.com')).expect(409);
    await here('change-email', to('not-an-email')).expect(400);
    expect(mailTo('taken@example.com')).toHaveLength(0);
  });

  it('answers 409 when the email was taken after the code was sent', async () => {
    const user = await addUser('slow@example.com');
    const here = await device('slow@example.com');
    await here('change-email', to('raced@example.com')).expect(200);
    await addUser('raced@example.com');

    await here('confirm-email-change', {
      code: codeFor('raced@example.com'),
    }).expect(409);

    expect(await emailOf(user.id)).toBe('slow@example.com');
    expect(mailTo('slow@example.com')).toHaveLength(0);
  });

  it('confirms only the address the latest code was sent to', async () => {
    const user = await addUser('typo@example.com');
    const here = await device('typo@example.com');
    await here('change-email', to('mistyped@example.com')).expect(200);
    const mistyped = codeFor('mistyped@example.com');

    // Within a minute nothing is sent, and the client is told so
    await here('change-email', to('right@example.com')).expect(429);
    expect(mailTo('right@example.com')).toHaveLength(0);

    passCooldown();
    await here('change-email', to('right@example.com')).expect(200);
    const right = codeFor('right@example.com');
    if (mistyped !== right) {
      await here('confirm-email-change', { code: mistyped }).expect(400);
    }
    await here('confirm-email-change', { code: right }).expect(200);
    expect(await emailOf(user.id)).toBe('right@example.com');
  });

  it('ends a password reset code sent to the old address', async () => {
    const user = await addUser('reset-old@example.com');
    const here = await device('reset-old@example.com');
    await here('forgot-password', { email: 'reset-old@example.com' });
    const reset = codeFor('reset-old@example.com');
    await here('change-email', to('reset-new@example.com')).expect(200);
    await here('confirm-email-change', {
      code: codeFor('reset-new@example.com'),
    }).expect(200);

    await here('reset-password', {
      email: 'reset-new@example.com',
      code: reset,
      password: 'attacker-password',
    }).expect(400);
    expect(await emailOf(user.id)).toBe('reset-new@example.com');
  });

  it('is cancelled by a change or a reset of the password', async () => {
    await addUser('cancel@example.com');
    const here = await device('cancel@example.com');
    await here('change-email', to('cancel-new@example.com')).expect(200);
    await here('change-password', {
      currentPassword: PASSWORD,
      newPassword: PASSWORD,
    }).expect(200);
    await here('confirm-email-change', {
      code: codeFor('cancel-new@example.com'),
    }).expect(400);

    passCooldown();
    await here('change-email', to('cancel-new@example.com')).expect(200);
    const code = codeFor('cancel-new@example.com');
    await here('forgot-password', { email: 'cancel@example.com' });
    await here('reset-password', {
      email: 'cancel@example.com',
      code: codeFor('cancel@example.com'),
      password: PASSWORD,
    }).expect(200);
    await here('confirm-email-change', { code }).expect(400);
  });

  describe('limits', () => {
    const MONTH_MS = 30 * 24 * 60 * 60 * 1000;
    const limit = (metric: string, max: number) => ({
      statusCode: 429,
      message: expect.any(String) as string,
      code: 'LIMIT_REACHED',
      metric,
      limit: max,
      availableAt: expect.any(String) as string,
    });

    it('lets the email change once in 30 days and tells when it can again', async () => {
      const user = await addUser('monthly@example.com');
      let here = await device('monthly@example.com');
      await here('change-email', to('monthly-2@example.com')).expect(200);
      const changed = await here('confirm-email-change', {
        code: codeFor('monthly-2@example.com'),
      }).expect(200);
      here = (path, body = {}) =>
        post(path, body, { cookies: cookiesOf(changed) });

      passCooldown();
      const answer = await here(
        'change-email',
        to('monthly-3@example.com'),
      ).expect(429);
      expect(answer.body).toEqual(limit('emailChanges', 1));
      const { availableAt } = answer.body as { availableAt: string };
      const changedAt = (
        await fake.account.findUnique({ where: { id: user.id } })
      )?.emailChangedAt as Date;
      expect(new Date(availableAt).getTime()).toBe(
        changedAt.getTime() + MONTH_MS,
      );
      expect(mailTo('monthly-3@example.com')).toHaveLength(0);

      // A month later it can change again
      await fake.account.update({
        where: { id: user.id },
        data: { emailChangedAt: new Date(Date.now() - MONTH_MS - 1000) },
      });
      await here('change-email', to('monthly-3@example.com')).expect(200);
    });

    it('refuses a code asked for before the last change', async () => {
      const user = await addUser('early@example.com');
      const here = await device('early@example.com');
      await here('change-email', to('early-2@example.com')).expect(200);
      await fake.account.update({
        where: { id: user.id },
        data: { emailChangedAt: new Date() },
      });

      const answer = await here('confirm-email-change', {
        code: codeFor('early-2@example.com'),
      }).expect(429);
      expect(answer.body).toEqual(limit('emailChanges', 1));
      expect(await emailOf(user.id)).toBe('early@example.com');
    });

    it('tells when the codes of the day are used up', async () => {
      const user = await addUser('codes@example.com');
      const here = await device('codes@example.com');
      // Sent earlier today: more requests would meet the limit per address
      for (let i = 0; i < EMAIL_CODES_PER_USER_A_DAY; i++) {
        await fake.emailCode.create({
          data: {
            userId: user.id,
            purpose: 'CHANGE_EMAIL',
            codeHash: 'x',
            newEmail: `codes-${i}@example.com`,
            expiresAt: new Date(),
            createdAt: new Date(Date.now() - 60 * 60 * 1000),
          },
        });
      }

      const answer = await here(
        'change-email',
        to('codes-over@example.com'),
      ).expect(429);
      expect(answer.body).toEqual(
        limit('emailCodes', EMAIL_CODES_PER_USER_A_DAY),
      );
      expect(mailTo('codes-over@example.com')).toHaveLength(0);
    });
  });

  it('needs a session', async () => {
    await post('change-email', to('nobody@example.com')).expect(401);
    await post('confirm-email-change', { code: '123456' }).expect(401);
  });
});
