import { generateKeyPairSync } from 'node:crypto';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  UnauthorizedException,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import { createAuthServices } from '../test/auth-services';
import { createFakePrisma } from '../test/fake-prisma';
import {
  EmailDto,
  LoginDto,
  RegisterDto,
  ResetPasswordDto,
  VerifyEmailDto,
} from './dto/auth.dto';
import {
  EMAIL_CODE_RESEND_COOLDOWN_MS,
  EmailCodeService,
} from './email-codes/email-code.service';
import { MailMessage, MailService } from './mail/mail.service';
import { SignInService } from './sign-in/sign-in.service';

const ENV_NAMES = ['JWT_PUBLIC_KEY', 'JWT_PRIVATE_KEY', 'JWT_REFRESH_SECRET'];
const EMAIL = 'user@example.com';
const PASSWORD = 'password123';
const NEW_PASSWORD = 'newPassword456';

const keys = generateKeyPairSync('rsa', {
  modulusLength: 2048,
  publicKeyEncoding: { type: 'spki', format: 'pem' },
  privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
});

function setup() {
  const { fake, prisma } = createFakePrisma();
  const sent: MailMessage[] = [];
  const send = jest.fn((message: MailMessage) => {
    sent.push(message);
    return Promise.resolve();
  });
  const {
    signIn,
    passwordReset,
    tokens: tokenService,
  } = createAuthServices({
    prisma,
    emailCodes: new EmailCodeService(prisma),
    mail: { send } as unknown as MailService,
  });

  /** The code from the latest email. */
  const lastCode = () => {
    const match = sent.at(-1)?.text.match(/\b(\d{6})\b/);
    if (!match) throw new Error('No code was emailed');
    return match[1];
  };

  /** Moves the clock past the resend cooldown. */
  const waitForCooldown = () =>
    jest.setSystemTime(Date.now() + EMAIL_CODE_RESEND_COOLDOWN_MS);

  return {
    fake,
    signIn,
    passwordReset,
    tokenService,
    sent,
    send,
    lastCode,
    waitForCooldown,
  };
}

const register = (signIn: SignInService) =>
  signIn.register({ name: 'Test User', email: EMAIL, password: PASSWORD });

/** A verified account with an active session; returns the setup. */
async function verifiedUser() {
  const ctx = setup();
  await register(ctx.signIn);
  await ctx.signIn.verifyEmail({ email: EMAIL, code: ctx.lastCode() });
  return ctx;
}

describe('email verification and password reset', () => {
  const saved = Object.fromEntries(
    ENV_NAMES.map((name) => [name, process.env[name]]),
  );

  beforeAll(() => {
    process.env.JWT_PUBLIC_KEY = keys.publicKey;
    process.env.JWT_PRIVATE_KEY = keys.privateKey;
    process.env.JWT_REFRESH_SECRET = 'test-refresh-secret';
  });

  beforeEach(() => {
    jest.useFakeTimers({
      now: new Date('2026-12-11T10:00:00Z'),
      doNotFake: ['nextTick', 'setImmediate'],
    });
  });

  afterEach(() => jest.useRealTimers());

  afterAll(() => {
    for (const name of ENV_NAMES) {
      if (saved[name] === undefined) delete process.env[name];
      else process.env[name] = saved[name];
    }
  });

  describe('register', () => {
    it('creates an unverified user, emails a code and issues no tokens', async () => {
      const { fake, signIn, sent } = setup();

      const result = await register(signIn);

      expect(result).toEqual({ email: EMAIL });
      expect(fake.user.rows[0].emailVerified).toBeNull();
      expect(fake.refreshToken.rows).toHaveLength(0);
      expect(sent).toHaveLength(1);
      expect(sent[0].to).toBe(EMAIL);
      expect(sent[0].subject).toContain('verification');
      expect(sent[0].text).toMatch(/\b\d{6}\b/);
    });

    it('refuses an email that is already registered', async () => {
      const { signIn } = setup();
      await register(signIn);

      await expect(register(signIn)).rejects.toBeInstanceOf(ConflictException);
    });

    it('creates one account when two requests register an email at once', async () => {
      const { signIn, fake } = setup();

      const results = await Promise.allSettled([
        register(signIn),
        register(signIn),
      ]);

      const refused = results.filter((result) => result.status === 'rejected');
      expect(refused).toHaveLength(1);
      expect(refused[0].reason).toBeInstanceOf(ConflictException);
      expect(fake.user.rows).toHaveLength(1);
    });

    it('still succeeds when the mail cannot be sent', async () => {
      const { signIn, send } = setup();
      send.mockRejectedValueOnce(new Error('SMTP down'));

      await expect(register(signIn)).resolves.toEqual({ email: EMAIL });
    });
  });

  describe('verifyEmail', () => {
    it('marks the email verified and signs the user in', async () => {
      const { fake, signIn, lastCode } = setup();
      await register(signIn);

      const session = await signIn.verifyEmail({
        email: EMAIL,
        code: lastCode(),
        rememberMe: true,
      });

      expect(fake.user.rows[0].emailVerified).toBeInstanceOf(Date);
      expect(session.tokens.accessToken).toBeTruthy();
      expect(session.persistent).toBe(true);
      expect(session.user).not.toHaveProperty('passwordHash');
    });

    it('rejects a wrong code', async () => {
      const { signIn, lastCode } = setup();
      await register(signIn);
      const wrong = lastCode() === '000000' ? '111111' : '000000';

      await expect(
        signIn.verifyEmail({ email: EMAIL, code: wrong }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('rejects an unknown email with the same error', async () => {
      const { signIn } = setup();

      await expect(
        signIn.verifyEmail({ email: 'nobody@example.com', code: '123456' }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('does not accept a password reset code', async () => {
      const { signIn, passwordReset, lastCode, waitForCooldown } = setup();
      await register(signIn);
      waitForCooldown();
      await passwordReset.forgotPassword(EMAIL);

      await expect(
        signIn.verifyEmail({ email: EMAIL, code: lastCode() }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });
  });

  describe('login', () => {
    it('refuses an unverified user with 403 and emails a new code', async () => {
      const { signIn, sent, waitForCooldown } = setup();
      await register(signIn);
      waitForCooldown();

      await expect(
        signIn.login({ email: EMAIL, password: PASSWORD }),
      ).rejects.toBeInstanceOf(ForbiddenException);
      expect(sent).toHaveLength(2);
    });

    it('does not reveal the verification state to a wrong password', async () => {
      const { signIn, sent } = setup();
      await register(signIn);

      await expect(
        signIn.login({ email: EMAIL, password: 'wrong-password' }),
      ).rejects.toBeInstanceOf(UnauthorizedException);
      expect(sent).toHaveLength(1);
    });

    it('signs in a verified user', async () => {
      const { signIn } = await verifiedUser();

      const session = await signIn.login({ email: EMAIL, password: PASSWORD });

      expect(session.tokens.accessToken).toBeTruthy();
    });
  });

  describe('resendVerification', () => {
    it('sends a new code that works', async () => {
      const { fake, signIn, sent, lastCode, waitForCooldown } = setup();
      await register(signIn);
      waitForCooldown();

      await signIn.resendVerification(EMAIL);
      await signIn.verifyEmail({ email: EMAIL, code: lastCode() });

      expect(sent).toHaveLength(2);
      expect(fake.user.rows[0].emailVerified).toBeInstanceOf(Date);
    });

    it('sends nothing within the cooldown', async () => {
      const { signIn, sent } = setup();
      await register(signIn);

      await signIn.resendVerification(EMAIL);

      expect(sent).toHaveLength(1);
    });

    it('answers success for an unknown or verified email without mail', async () => {
      const { signIn, sent, waitForCooldown } = await verifiedUser();
      waitForCooldown();

      await expect(signIn.resendVerification(EMAIL)).resolves.toEqual({
        success: true,
      });
      await expect(
        signIn.resendVerification('nobody@example.com'),
      ).resolves.toEqual({ success: true });
      expect(sent).toHaveLength(1);
    });
  });

  describe('forgotPassword and resetPassword', () => {
    it('answers success for an unknown email without mail', async () => {
      const { passwordReset, sent } = setup();

      await expect(
        passwordReset.forgotPassword('nobody@example.com'),
      ).resolves.toEqual({ success: true });
      expect(sent).toHaveLength(0);
    });

    it('sets the new password and signs out every session', async () => {
      const { fake, signIn, passwordReset, sent, lastCode } =
        await verifiedUser();
      expect(fake.refreshToken.rows).toHaveLength(1);

      await passwordReset.forgotPassword(EMAIL);
      expect(sent.at(-1)!.subject).toContain('password reset');
      await passwordReset.resetPassword({
        email: EMAIL,
        code: lastCode(),
        password: NEW_PASSWORD,
      });

      const user = fake.user.rows[0];
      expect(
        await bcrypt.compare(NEW_PASSWORD, user.passwordHash as string),
      ).toBe(true);
      expect(fake.refreshToken.rows[0].revokedAt).toBeInstanceOf(Date);
      await expect(
        signIn.login({ email: EMAIL, password: PASSWORD }),
      ).rejects.toBeInstanceOf(UnauthorizedException);
      await expect(
        signIn.login({ email: EMAIL, password: NEW_PASSWORD }),
      ).resolves.toHaveProperty('tokens');
    });

    it('verifies the email of an unverified account', async () => {
      const { fake, signIn, passwordReset, lastCode, waitForCooldown } =
        setup();
      await register(signIn);
      waitForCooldown();

      await passwordReset.forgotPassword(EMAIL);
      await passwordReset.resetPassword({
        email: EMAIL,
        code: lastCode(),
        password: NEW_PASSWORD,
      });

      expect(fake.user.rows[0].emailVerified).toBeInstanceOf(Date);
    });

    it('rejects a wrong code and keeps the old password', async () => {
      const { fake, passwordReset, lastCode } = await verifiedUser();
      await passwordReset.forgotPassword(EMAIL);
      const wrong = lastCode() === '000000' ? '111111' : '000000';
      const oldHash = fake.user.rows[0].passwordHash;

      await expect(
        passwordReset.resetPassword({
          email: EMAIL,
          code: wrong,
          password: NEW_PASSWORD,
        }),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(fake.user.rows[0].passwordHash).toBe(oldHash);
    });

    it('does not accept an email verification code', async () => {
      const { signIn, passwordReset, lastCode } = setup();
      await register(signIn);

      await expect(
        passwordReset.resetPassword({
          email: EMAIL,
          code: lastCode(),
          password: NEW_PASSWORD,
        }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });
  });

  describe('DTO validation', () => {
    it.each(['12345', '1234567', '12a456', ' 123456'])(
      'rejects the code "%s"',
      async (code) => {
        const verify = Object.assign(new VerifyEmailDto(), {
          email: EMAIL,
          code,
        });
        const reset = Object.assign(new ResetPasswordDto(), {
          email: EMAIL,
          code,
          password: NEW_PASSWORD,
        });

        expect(await validate(verify)).not.toHaveLength(0);
        expect(await validate(reset)).not.toHaveLength(0);
      },
    );

    it('rejects a new password shorter than 6 characters', async () => {
      const dto = Object.assign(new ResetPasswordDto(), {
        email: EMAIL,
        code: '123456',
        password: '12345',
      });

      expect(await validate(dto)).not.toHaveLength(0);
    });

    it('accepts a valid reset request', async () => {
      const dto = Object.assign(new ResetPasswordDto(), {
        email: EMAIL,
        code: '123456',
        password: NEW_PASSWORD,
      });

      expect(await validate(dto)).toHaveLength(0);
    });

    it.each([
      LoginDto,
      RegisterDto,
      EmailDto,
      VerifyEmailDto,
      ResetPasswordDto,
    ])('%p trims and lower-cases the email', (Dto) => {
      const dto = plainToInstance(Dto, { email: '  User@Example.COM ' });

      expect(dto.email).toBe(EMAIL);
    });
  });

  describe('email case', () => {
    it('stores the email lower-cased and signs in with any case', async () => {
      const { fake, signIn, lastCode } = setup();
      await signIn.register({
        name: 'Test User',
        email: 'User@Example.com',
        password: PASSWORD,
      });
      await signIn.verifyEmail({
        email: 'USER@example.com',
        code: lastCode(),
      });

      expect(fake.user.rows[0].email).toBe(EMAIL);
      await expect(
        signIn.login({ email: 'User@EXAMPLE.com', password: PASSWORD }),
      ).resolves.toHaveProperty('user.email', EMAIL);
    });

    it('refuses an email that differs from a registered one only by case', async () => {
      const { signIn } = setup();
      await register(signIn);

      await expect(
        signIn.register({
          name: 'Other',
          email: 'USER@EXAMPLE.COM',
          password: PASSWORD,
        }),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('refresh', () => {
    it('rotates a refresh token for only one of two parallel requests', async () => {
      const { signIn, tokenService } = await verifiedUser();
      const { tokens, user } = await signIn.login({
        email: EMAIL,
        password: PASSWORD,
      });
      const userId = user.id;

      const results = await Promise.allSettled([
        tokenService.refresh(userId, tokens.refreshToken),
        tokenService.refresh(userId, tokens.refreshToken),
      ]);

      expect(results.map((result) => result.status).sort()).toEqual([
        'fulfilled',
        'rejected',
      ]);
      const failure = results.find((result) => result.status === 'rejected');
      expect(failure?.reason).toBeInstanceOf(UnauthorizedException);
    });

    it('rejects a token that was already rotated', async () => {
      const { signIn, tokenService } = await verifiedUser();
      const { tokens, user } = await signIn.login({
        email: EMAIL,
        password: PASSWORD,
      });
      await tokenService.refresh(user.id, tokens.refreshToken);

      await expect(
        tokenService.refresh(user.id, tokens.refreshToken),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('issues distinct refresh tokens within the same second', async () => {
      const { fake, signIn } = await verifiedUser();

      const first = await signIn.login({ email: EMAIL, password: PASSWORD });
      const second = await signIn.login({ email: EMAIL, password: PASSWORD });

      expect(first.tokens.refreshToken).not.toBe(second.tokens.refreshToken);
      const hashes = fake.refreshToken.rows.map((row) => row.tokenHash);
      expect(new Set(hashes).size).toBe(hashes.length);
    });
  });
});
