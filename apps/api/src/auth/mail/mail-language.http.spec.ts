import { PASSWORD, useAuthApp } from '../../../test/auth/auth-app';

describe('Language of the emails', () => {
  const { post, addUser, device, mailTo, codeFor, passCooldown } = useAuthApp();
  const subjectTo = (email: string) => mailTo(email).at(-1)?.subject;

  it.each([
    ['es', 'spanish', 'Tu código para restablecer la contraseña de CVKeeper'],
    [
      'es-MX,es;q=0.9,en;q=0.8',
      'mexican',
      'Tu código para restablecer la contraseña de CVKeeper',
    ],
    ['de,ru;q=0.5', 'second', 'Ваш код для сброса пароля CVKeeper'],
    ['de', 'unknown', 'Your CVKeeper password reset code'],
    ['*', 'any', 'Your CVKeeper password reset code'],
  ])('answers Accept-Language "%s"', async (language, name, subject) => {
    const email = `${name}@example.com`;
    await addUser(email);

    await post('forgot-password', { email }, { language }).expect(200);

    expect(subjectTo(email)).toBe(subject);
  });

  it('writes sign-up codes in the language of each request', async () => {
    const email = 'signup@example.com';
    const subjects: (string | undefined)[] = [];

    await post(
      'register',
      { name: 'New', email, password: PASSWORD },
      { language: 'ru' },
    ).expect(201);
    subjects.push(subjectTo(email));
    passCooldown();
    await post('resend-verification', { email }, { language: 'en' }).expect(
      200,
    );
    subjects.push(subjectTo(email));
    passCooldown();
    await post(
      'login',
      { email, password: PASSWORD },
      { language: 'es' },
    ).expect(403);
    subjects.push(subjectTo(email));

    expect(subjects).toEqual([
      'Ваш код подтверждения CVKeeper',
      'Your CVKeeper verification code',
      'Tu código de verificación de CVKeeper',
    ]);
  });

  it('writes the email change code and the notice in it too', async () => {
    await addUser('from@example.com');
    const here = await device('from@example.com');

    await here(
      'change-email',
      { newEmail: 'to@example.com', currentPassword: PASSWORD },
      undefined,
      'es',
    ).expect(200);
    await here(
      'confirm-email-change',
      { code: codeFor('to@example.com') },
      undefined,
      'es',
    ).expect(200);

    expect(subjectTo('to@example.com')).toBe(
      'Tu código para cambiar el email de CVKeeper',
    );
    expect(subjectTo('from@example.com')).toBe(
      'Se ha cambiado el email de tu cuenta de CVKeeper',
    );
  });
});
