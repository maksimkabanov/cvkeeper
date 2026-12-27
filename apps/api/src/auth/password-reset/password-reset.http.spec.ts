import { PASSWORD, useAuthApp, wrong } from '../../../test/auth/auth-app';

const NEW_PASSWORD = 'new-password-456';

describe('Password reset', () => {
  const { post, login, device, addUser, mailTo, codeFor } = useAuthApp();
  const reset = (email: string, code: string, password = NEW_PASSWORD) =>
    post('reset-password', { email, code, password });

  it('sets the new password and signs out every device', async () => {
    const email = 'forgot@example.com';
    await addUser(email);
    const there = await device(email);

    await post('forgot-password', { email }).expect(200);
    await reset(email, codeFor(email)).expect(200);

    await there('refresh').expect(401);
    await login(email, PASSWORD).expect(401);
    await login(email, NEW_PASSWORD).expect(200);
  });

  it('refuses a wrong code, a short and a too long password', async () => {
    const email = 'refused@example.com';
    await addUser(email);
    await post('forgot-password', { email });
    const code = codeFor(email);

    await reset(email, wrong(code)).expect(400);
    await reset(email, code, '12345').expect(400);
    await reset(email, code, 'x'.repeat(73)).expect(400);
    await login(email, PASSWORD).expect(200);
  });

  it('confirms the email of an unverified account, but not with a sign-up code', async () => {
    const email = 'unverified@example.com';
    await post('register', { name: 'Test User', email, password: PASSWORD });
    await reset(email, codeFor(email)).expect(400);

    await post('forgot-password', { email });
    await reset(email, codeFor(email)).expect(200);
    await login(email, NEW_PASSWORD).expect(200);
  });

  it('answers the same for an unknown email, without mail', async () => {
    const email = 'nobody@example.com';
    const answer = await post('forgot-password', { email }).expect(200);
    expect(answer.body).toEqual({ success: true, checkSpam: true });
    expect(mailTo(email)).toHaveLength(0);
  });
});
