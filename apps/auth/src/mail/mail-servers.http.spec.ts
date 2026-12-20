import { PASSWORD, useAuthApp } from '../../test/auth-app';
import { RESEND_CODES_A_DAY } from '../email-codes/email-code.service';

const signUp = (email: string) => ({ name: 'New', email, password: PASSWORD });

describe('Mail servers', () => {
  const { fake, post, device, addUser, mailTo, login } = useAuthApp();

  it('sends a sign-up code through Resend and says nothing of spam', async () => {
    const answer = await post('register', signUp('fresh@example.com')).expect(
      201,
    );

    expect(answer.body).toEqual({
      email: 'fresh@example.com',
      checkSpam: false,
    });
    expect(mailTo('fresh@example.com').map(({ via }) => via)).toEqual([
      'RESEND',
    ]);
  });

  it('sends reset codes through the own server and tells to look in spam', async () => {
    await addUser('reset@example.com');

    for (const email of ['reset@example.com', 'nobody@example.com']) {
      const answer = await post('forgot-password', { email }).expect(200);
      expect(answer.body).toEqual({ success: true, checkSpam: true });
    }
    expect(mailTo('reset@example.com').map(({ via }) => via)).toEqual(['OWN']);
  });

  it('sends email change codes and the notice through the own server', async () => {
    await addUser('mover@example.com');
    const here = await device('mover@example.com');

    const answer = await here('change-email', {
      newEmail: 'moved@example.com',
      currentPassword: PASSWORD,
    }).expect(200);

    expect(answer.body).toEqual({ success: true, checkSpam: true });
    expect(mailTo('moved@example.com').map(({ via }) => via)).toEqual(['OWN']);
  });

  it('tells a sign-in with an unverified email where its code went', async () => {
    await post('register', signUp('later@example.com')).expect(201);
    fake.emailCode.rows.forEach((row) => {
      row.createdAt = new Date(Date.now() - 120_000);
    });

    const answer = await login('later@example.com').expect(403);

    expect(answer.body).toMatchObject({ statusCode: 403, checkSpam: false });
  });
});

// Files of their own: a used-up quota and a failed Resend last for every test
describe('Mail servers over the Resend quota', () => {
  const { fake, post, mailTo } = useAuthApp();

  beforeAll(async () => {
    for (let i = 0; i < RESEND_CODES_A_DAY; i++) {
      await fake.emailCode.create({
        data: {
          userId: `other-${i}`,
          purpose: 'VERIFY_EMAIL',
          codeHash: 'x',
          sentVia: 'RESEND',
          expiresAt: new Date(),
        },
      });
    }
  });

  it('sends sign-up codes through the own server and tells to look in spam', async () => {
    const answer = await post('register', signUp('over@example.com')).expect(
      201,
    );

    expect(answer.body).toEqual({ email: 'over@example.com', checkSpam: true });
    expect(mailTo('over@example.com').map(({ via }) => via)).toEqual(['OWN']);
  });

  it('tells every email the same on resend-verification', async () => {
    for (const email of ['over@example.com', 'stranger@example.com']) {
      const answer = await post('resend-verification', { email }).expect(200);
      expect(answer.body).toEqual({ success: true, checkSpam: true });
    }
  });
});

describe('Mail servers when Resend fails', () => {
  const { post, mailTo, setFailing } = useAuthApp();

  it('sends the code through the own server and tells to look in spam', async () => {
    setFailing('RESEND', true);

    const answer = await post('register', signUp('failed@example.com')).expect(
      201,
    );

    expect(answer.body).toEqual({
      email: 'failed@example.com',
      checkSpam: true,
    });
    expect(mailTo('failed@example.com').map(({ via }) => via)).toEqual(['OWN']);
  });

  it('leaves Resend alone for a while after it failed', async () => {
    setFailing('RESEND', false);

    const answer = await post('register', signUp('after@example.com')).expect(
      201,
    );

    expect(answer.body).toEqual({
      email: 'after@example.com',
      checkSpam: true,
    });
    expect(mailTo('after@example.com').map(({ via }) => via)).toEqual(['OWN']);
  });
});
