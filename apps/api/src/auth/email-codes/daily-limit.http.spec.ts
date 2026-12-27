import { PASSWORD, useAuthApp } from '../../../test/auth/auth-app';
import { EMAIL_CODES_A_DAY } from './email-code.service';

const DAY_MS = 24 * 60 * 60 * 1000;

// A file of its own: the used-up day would stop the codes of other tests
describe('Daily limit of all email codes', () => {
  const { fake, post, login, addUser, mailTo, device } = useAuthApp();

  /** Codes sent to others; the first one `ago` milliseconds ago. */
  async function useUpTheDay(ago = 60 * 60 * 1000) {
    fake.emailCode.rows.length = 0;
    const first = new Date(Date.now() - ago);
    for (let i = 0; i < EMAIL_CODES_A_DAY; i++) {
      await fake.emailCode.create({
        data: {
          userId: `other-${i}`,
          purpose: 'VERIFY_EMAIL',
          codeHash: 'x',
          expiresAt: new Date(),
          createdAt: i === 0 ? first : new Date(),
        },
      });
    }
    return new Date(first.getTime() + DAY_MS).toISOString();
  }

  const refusal = (availableAt: string) => ({
    statusCode: 503,
    message: expect.any(String) as string,
    code: 'SERVICE_LIMIT_REACHED',
    availableAt,
  });

  it('refuses a sign-up before the account is made, and tells when to come back', async () => {
    const availableAt = await useUpTheDay();

    const answer = await post('register', {
      name: 'Late',
      email: 'late@example.com',
      password: PASSWORD,
    }).expect(503);

    expect(answer.body).toEqual(refusal(availableAt));
    expect(
      fake.account.rows.some((user) => user.email === 'late@example.com'),
    ).toBe(false);
    expect(mailTo('late@example.com')).toHaveLength(0);
  });

  it('tells every email the same on the public routes', async () => {
    const availableAt = await useUpTheDay();
    await addUser('known@example.com');
    await fake.account.create({
      data: { email: 'unverified@example.com', name: 'U', passwordHash: 'x' },
    });

    for (const email of [
      'known@example.com',
      'unverified@example.com',
      'nobody@example.com',
    ]) {
      for (const path of ['resend-verification', 'forgot-password']) {
        const answer = await post(path, { email }).expect(503);
        expect(answer.body).toEqual(refusal(availableAt));
      }
      expect(mailTo(email)).toHaveLength(0);
    }
  });

  it('refuses the code of an unverified sign-in, but not a sign-in', async () => {
    fake.emailCode.rows.length = 0;
    await post('register', {
      name: 'Before',
      email: 'before@example.com',
      password: PASSWORD,
    }).expect(201);
    await addUser('verified@example.com');
    const availableAt = await useUpTheDay();

    const answer = await login('before@example.com').expect(503);

    expect(answer.body).toEqual(refusal(availableAt));
    expect(mailTo('before@example.com')).toHaveLength(1);
    await login('verified@example.com').expect(200);
  });

  it('refuses an email change', async () => {
    await addUser('mover@example.com');
    const here = await device('mover@example.com');
    const availableAt = await useUpTheDay();

    const answer = await here('change-email', {
      newEmail: 'moved@example.com',
      currentPassword: PASSWORD,
    }).expect(503);

    expect(answer.body).toEqual(refusal(availableAt));
    expect(mailTo('moved@example.com')).toHaveLength(0);
  });

  it('lets codes go out once the first one of the day is a day old', async () => {
    await useUpTheDay(DAY_MS + 1000);

    await post('register', {
      name: 'Next day',
      email: 'next-day@example.com',
      password: PASSWORD,
    }).expect(201);
    expect(mailTo('next-day@example.com')).toHaveLength(1);
  });
});
