import {
  cookiesOf,
  PASSWORD as OLD,
  useAuthApp,
} from '../../../test/auth/auth-app';
import { CREDENTIAL_ATTEMPTS_PER_WINDOW } from '../rate-limits';

const NEW = 'New-password-715';

describe('POST /api/auth/change-password', () => {
  const { post, login, device, addUser } = useAuthApp();
  const change = { currentPassword: OLD, newPassword: NEW };

  it('changes the password, keeps this device and signs out the others', async () => {
    await addUser('change@example.com');
    const here = await device('change@example.com');
    const there = await device('change@example.com');

    const answer = await here('change-password', change).expect(200);

    expect(JSON.stringify(answer.body)).not.toContain('passwordHash');
    await there('refresh').expect(401);
    // The old token of this device is ended too, the new one works
    await here('refresh').expect(401);
    await here('refresh', {}, cookiesOf(answer)).expect(201);

    await login('change@example.com', OLD).expect(401);
    await login('change@example.com', NEW).expect(200);
  });

  it('keeps the "remember me" choice of the device', async () => {
    await addUser('remember@example.com');
    const remembered = await device('remember@example.com', true);
    const kept = await remembered('change-password', change).expect(200);
    expect(cookiesOf(kept)).toHaveLength(2);
    for (const cookie of cookiesOf(kept)) expect(cookie).toContain('Max-Age');

    await addUser('session@example.com');
    const session = await device('session@example.com');
    const dropped = await session('change-password', change).expect(200);
    expect(cookiesOf(dropped).join()).not.toContain('Max-Age');
  });

  it('refuses a new password over 72 bytes', async () => {
    await addUser('too-long@example.com');
    const here = await device('too-long@example.com');
    await here('change-password', {
      ...change,
      newPassword: `Aa1${'x'.repeat(70)}`,
    }).expect(400);
    await login('too-long@example.com', OLD).expect(200);
  });

  it('answers 403 to a wrong current password and changes nothing', async () => {
    await addUser('wrong@example.com');
    const here = await device('wrong@example.com');
    await here('change-password', {
      ...change,
      currentPassword: 'not-it',
    }).expect(403);

    await here('refresh').expect(201);
    await login('wrong@example.com', OLD).expect(200);
  });

  it('needs a session and a new password that keeps the rules', async () => {
    await post('change-password', change).expect(401);
    await addUser('short@example.com');
    const here = await device('short@example.com');
    await here('change-password', {
      ...change,
      newPassword: 'password',
    }).expect(400);
  });

  it('limits password guessing', async () => {
    await addUser('guessed@example.com');
    const here = await device('guessed@example.com');
    const guess = { ...change, currentPassword: 'guess' };
    for (let i = 0; i < CREDENTIAL_ATTEMPTS_PER_WINDOW; i++) {
      await here('change-password', guess).expect(403);
    }
    await here('change-password', change).expect(429);
  });
});
