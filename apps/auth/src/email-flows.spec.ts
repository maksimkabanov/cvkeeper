import { generateKeyPairSync } from 'node:crypto';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { validate } from 'class-validator';

import { createFakePrisma } from '../test/fake-prisma';
import { AuthService } from './app.service';
import { ResetPasswordDto, VerifyEmailDto } from './dto/auth.dto';
import {
  EMAIL_CODE_RESEND_COOLDOWN_MS,
  EmailCodeService,
} from './email-codes/email-code.service';
import { MailMessage, MailService } from './mail/mail.service';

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
  const service = new AuthService(
    prisma,
    new JwtService({}),
    new EmailCodeService(prisma),
    { send } as unknown as MailService,
  );

  /** The code from the latest email. */
  const lastCode = () => {
    const match = sent.at(-1)?.text.match(/\b(\d{6})\b/);
    if (!match) throw new Error('No code was emailed');
    return match[1];
  };

  /** Moves the clock past the resend cooldown. */
  const waitForCooldown = () =>
    jest.setSystemTime(Date.now() + EMAIL_CODE_RESEND_COOLDOWN_MS);

  return { fake, service, sent, send, lastCode, waitForCooldown };
}

const register = (service: AuthService) =>
  service.register({ name: 'Test User', email: EMAIL, password: PASSWORD });

/** A verified account with an active session; returns the setup. */
async function verifiedUser() {
  const ctx = setup();
  await register(ctx.service);
  await ctx.service.verifyEmail({ email: EMAIL, code: ctx.lastCode() });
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
      const { fake, service, sent } = setup();

      const result = await register(service);

      expect(result).toEqual({ email: EMAIL });
      expect(fake.user.rows[0].emailVerified).toBeNull();
      expect(fake.refreshToken.rows).toHaveLength(0);
      expect(sent).toHaveLength(1);
      expect(sent[0].to).toBe(EMAIL);
      expect(sent[0].subject).toContain('verification');
      expect(sent[0].text).toMatch(/\b\d{6}\b/);
    });

    it('refuses an email that is already registered', async () => {
      const { service } = setup();
      await register(service);

      await expect(register(service)).rejects.toBeInstanceOf(ConflictException);
    });

    it('still succeeds when the mail cannot be sent', async () => {
      const { service, send } = setup();
      send.mockRejectedValueOnce(new Error('SMTP down'));

      await expect(register(service)).resolves.toEqual({ email: EMAIL });
    });
  });

  describe('verifyEmail', () => {
    it('marks the email verified and signs the user in', async () => {
      const { fake, service, lastCode } = setup();
      await register(service);

      const session = await service.verifyEmail({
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
      const { service, lastCode } = setup();
      await register(service);
      const wrong = lastCode() === '000000' ? '111111' : '000000';

      await expect(
        service.verifyEmail({ email: EMAIL, code: wrong }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('rejects an unknown email with the same error', async () => {
      const { service } = setup();

      await expect(
        service.verifyEmail({ email: 'nobody@example.com', code: '123456' }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('does not accept a password reset code', async () => {
      const { service, lastCode, waitForCooldown } = setup();
      await register(service);
      waitForCooldown();
      await service.forgotPassword(EMAIL);

      await expect(
        service.verifyEmail({ email: EMAIL, code: lastCode() }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });
  });

  describe('login', () => {
    it('refuses an unverified user with 403 and emails a new code', async () => {
      const { service, sent, waitForCooldown } = setup();
      await register(service);
      waitForCooldown();

      await expect(
        service.login({ email: EMAIL, password: PASSWORD }),
      ).rejects.toBeInstanceOf(ForbiddenException);
      expect(sent).toHaveLength(2);
    });

    it('does not reveal the verification state to a wrong password', async () => {
      const { service, sent } = setup();
      await register(service);

      await expect(
        service.login({ email: EMAIL, password: 'wrong-password' }),
      ).rejects.toBeInstanceOf(UnauthorizedException);
      expect(sent).toHaveLength(1);
    });

    it('signs in a verified user', async () => {
      const { service } = await verifiedUser();

      const session = await service.login({ email: EMAIL, password: PASSWORD });

      expect(session.tokens.accessToken).toBeTruthy();
    });
  });

  describe('resendVerification', () => {
    it('sends a new code that works', async () => {
      const { fake, service, sent, lastCode, waitForCooldown } = setup();
      await register(service);
      waitForCooldown();

      await service.resendVerification(EMAIL);
      await service.verifyEmail({ email: EMAIL, code: lastCode() });

      expect(sent).toHaveLength(2);
      expect(fake.user.rows[0].emailVerified).toBeInstanceOf(Date);
    });

    it('sends nothing within the cooldown', async () => {
      const { service, sent } = setup();
      await register(service);

      await service.resendVerification(EMAIL);

      expect(sent).toHaveLength(1);
    });

    it('answers success for an unknown or verified email without mail', async () => {
      const { service, sent, waitForCooldown } = await verifiedUser();
      waitForCooldown();

      await expect(service.resendVerification(EMAIL)).resolves.toEqual({
        success: true,
      });
      await expect(
        service.resendVerification('nobody@example.com'),
      ).resolves.toEqual({ success: true });
      expect(sent).toHaveLength(1);
    });
  });

  describe('forgotPassword and resetPassword', () => {
    it('answers success for an unknown email without mail', async () => {
      const { service, sent } = setup();

      await expect(
        service.forgotPassword('nobody@example.com'),
      ).resolves.toEqual({ success: true });
      expect(sent).toHaveLength(0);
    });

    it('sets the new password and signs out every session', async () => {
      const { fake, service, sent, lastCode } = await verifiedUser();
      expect(fake.refreshToken.rows).toHaveLength(1);

      await service.forgotPassword(EMAIL);
      expect(sent.at(-1)!.subject).toContain('password reset');
      await service.resetPassword({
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
        service.login({ email: EMAIL, password: PASSWORD }),
      ).rejects.toBeInstanceOf(UnauthorizedException);
      await expect(
        service.login({ email: EMAIL, password: NEW_PASSWORD }),
      ).resolves.toHaveProperty('tokens');
    });

    it('verifies the email of an unverified account', async () => {
      const { fake, service, lastCode, waitForCooldown } = setup();
      await register(service);
      waitForCooldown();

      await service.forgotPassword(EMAIL);
      await service.resetPassword({
        email: EMAIL,
        code: lastCode(),
        password: NEW_PASSWORD,
      });

      expect(fake.user.rows[0].emailVerified).toBeInstanceOf(Date);
    });

    it('rejects a wrong code and keeps the old password', async () => {
      const { fake, service, lastCode } = await verifiedUser();
      await service.forgotPassword(EMAIL);
      const wrong = lastCode() === '000000' ? '111111' : '000000';
      const oldHash = fake.user.rows[0].passwordHash;

      await expect(
        service.resetPassword({
          email: EMAIL,
          code: wrong,
          password: NEW_PASSWORD,
        }),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(fake.user.rows[0].passwordHash).toBe(oldHash);
    });

    it('does not accept an email verification code', async () => {
      const { service, lastCode } = setup();
      await register(service);

      await expect(
        service.resetPassword({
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
  });
});
