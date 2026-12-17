import { generateKeyPairSync } from 'node:crypto';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { validate } from 'class-validator';
import type express from 'express';

import { createAuthServices } from '../test/auth-services';
import { AccountService } from './account/account.service';
import { EmailChangeService } from './email-change/email-change.service';
import { AuthController } from './app.controller';
import { CaptchaService } from './captcha/captcha.service';
import { EmailCodeService } from './email-codes/email-code.service';
import { MailService } from './mail/mail.service';
import { LoginDto } from './dto/auth.dto';
import { PasswordResetService } from './password-reset/password-reset.service';
import { PrismaService } from './prisma.service';
import { SignInService } from './sign-in/sign-in.service';
import {
  ACCESS_TOKEN_TTL_MS,
  PERSISTENT_REFRESH_TOKEN_TTL_MS,
  SESSION_REFRESH_TOKEN_TTL_MS,
} from './token-lifetimes';
import { TokenService } from './tokens/token.service';
import { AuthSession } from './types';

const DAY_MS = 24 * 60 * 60 * 1000;
const ENV_NAMES = ['JWT_PUBLIC_KEY', 'JWT_PRIVATE_KEY', 'JWT_REFRESH_SECRET'];
const PASSWORD = 'password123';

const keys = generateKeyPairSync('rsa', {
  modulusLength: 2048,
  publicKeyEncoding: { type: 'spki', format: 'pem' },
  privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
});

const user = {
  id: 'user-1',
  email: 'user@example.com',
  name: 'Test User',
  emailVerified: new Date() as Date | null,
  passwordHash: '',
  createdAt: new Date(),
  updatedAt: new Date(),
};

type StoredToken = {
  id: string;
  userId: string;
  tokenHash: string;
  expiresAt: Date;
  persistent: boolean;
};

function createService() {
  const created: StoredToken[] = [];
  let storedToken: StoredToken | null = null;
  const prisma = {
    user: {
      findUnique: jest.fn().mockResolvedValue(user),
      create: jest.fn().mockResolvedValue(user),
      update: jest.fn().mockResolvedValue(user),
    },
    refreshToken: {
      create: jest.fn(({ data }: { data: Omit<StoredToken, 'id'> }) => {
        created.push({ id: `token-${created.length}`, ...data });
        return Promise.resolve({});
      }),
      findFirst: jest.fn(() => Promise.resolve(storedToken)),
      updateMany: jest.fn().mockResolvedValue({ count: 1 }),
    },
  };
  const emailCodes = { consume: jest.fn().mockResolvedValue(true) };
  const { signIn, tokens } = createAuthServices({
    prisma: prisma as unknown as PrismaService,
    emailCodes: emailCodes as unknown as EmailCodeService,
    mail: {} as MailService,
  });
  return {
    signIn,
    tokenService: tokens,
    prisma,
    created,
    storeToken: (token: StoredToken) => {
      storedToken = token;
    },
  };
}

function refreshTokenLifetimeMs(refreshToken: string): number {
  const payload = new JwtService({}).decode<{ iat: number; exp: number }>(
    refreshToken,
  );
  return (payload.exp - payload.iat) * 1000;
}

describe('remember me', () => {
  const saved = Object.fromEntries(
    ENV_NAMES.map((name) => [name, process.env[name]]),
  );

  beforeAll(async () => {
    user.passwordHash = await bcrypt.hash(PASSWORD, 4);
    process.env.JWT_PUBLIC_KEY = keys.publicKey;
    process.env.JWT_PRIVATE_KEY = keys.privateKey;
    process.env.JWT_REFRESH_SECRET = 'test-refresh-secret';
  });

  afterAll(() => {
    for (const name of ENV_NAMES) {
      if (saved[name] === undefined) delete process.env[name];
      else process.env[name] = saved[name];
    }
  });

  describe('SignInService and TokenService', () => {
    it('issues a 400-day persistent refresh token with rememberMe', async () => {
      const { signIn, created } = createService();

      const session = await signIn.login({
        email: user.email,
        password: PASSWORD,
        rememberMe: true,
      });

      expect(session.persistent).toBe(true);
      expect(refreshTokenLifetimeMs(session.tokens.refreshToken)).toBe(
        PERSISTENT_REFRESH_TOKEN_TTL_MS,
      );
      expect(PERSISTENT_REFRESH_TOKEN_TTL_MS).toBe(400 * DAY_MS);
      expect(created).toHaveLength(1);
      expect(created[0].persistent).toBe(true);
      expect(created[0].expiresAt.getTime() - Date.now()).toBeGreaterThan(
        399 * DAY_MS,
      );
    });

    it.each([
      ['false', false],
      ['omitted', undefined],
    ])(
      'issues a 7-day session refresh token when rememberMe is %s',
      async (_label, rememberMe) => {
        const { signIn, created } = createService();

        const session = await signIn.login({
          email: user.email,
          password: PASSWORD,
          rememberMe,
        });

        expect(session.persistent).toBe(false);
        expect(refreshTokenLifetimeMs(session.tokens.refreshToken)).toBe(
          SESSION_REFRESH_TOKEN_TTL_MS,
        );
        expect(created[0].persistent).toBe(false);
        expect(created[0].expiresAt.getTime() - Date.now()).toBeLessThanOrEqual(
          7 * DAY_MS,
        );
      },
    );

    it('applies rememberMe on email verification too', async () => {
      const { signIn, prisma, created } = createService();
      prisma.user.findUnique.mockResolvedValueOnce({
        ...user,
        emailVerified: null,
      });

      const session = await signIn.verifyEmail({
        email: user.email,
        code: '123456',
        rememberMe: true,
      });

      expect(session.persistent).toBe(true);
      expect(created[0].persistent).toBe(true);
    });

    it.each([true, false])(
      'keeps persistent=%s across refresh token rotation',
      async (persistent) => {
        const { tokenService, created, storeToken } = createService();
        storeToken({
          id: 'old',
          userId: user.id,
          tokenHash: 'hash',
          expiresAt: new Date(Date.now() + DAY_MS),
          persistent,
        });

        const session = await tokenService.refresh(
          user.id,
          'old-refresh-token',
        );

        expect(session.persistent).toBe(persistent);
        expect(created[0].persistent).toBe(persistent);
        expect(refreshTokenLifetimeMs(session.tokens.refreshToken)).toBe(
          persistent
            ? PERSISTENT_REFRESH_TOKEN_TTL_MS
            : SESSION_REFRESH_TOKEN_TTL_MS,
        );
      },
    );
  });

  describe('AuthController cookies', () => {
    function loginWith(persistent: boolean) {
      const { passwordHash: _passwordHash, ...safeUser } = user;
      const session: AuthSession = {
        user: safeUser,
        tokens: { accessToken: 'access', refreshToken: 'refresh' },
        persistent,
      };
      const signIn = {
        login: jest.fn().mockResolvedValue(session),
      } as unknown as SignInService;
      const cookie = jest.fn();
      const res = { cookie } as unknown as express.Response;
      const body = new AuthController(
        signIn,
        {} as PasswordResetService,
        {} as TokenService,
        {} as AccountService,
        {} as EmailChangeService,
        {} as CaptchaService,
      ).login(res, {
        email: user.email,
        password: PASSWORD,
      });
      return { body, cookie };
    }

    it('sets persistent cookies with rememberMe', async () => {
      const { body, cookie } = loginWith(true);
      await body;

      expect(cookie).toHaveBeenCalledWith(
        'access_token',
        'access',
        expect.objectContaining({
          httpOnly: true,
          maxAge: ACCESS_TOKEN_TTL_MS,
        }),
      );
      expect(cookie).toHaveBeenCalledWith(
        'refresh_token',
        'refresh',
        expect.objectContaining({
          httpOnly: true,
          maxAge: PERSISTENT_REFRESH_TOKEN_TTL_MS,
        }),
      );
    });

    it('sets session cookies (no maxAge) without rememberMe', async () => {
      const { body, cookie } = loginWith(false);
      await body;

      expect(cookie).toHaveBeenCalledTimes(2);
      for (const [, , options] of cookie.mock.calls as [
        string,
        string,
        Record<string, unknown>,
      ][]) {
        expect(options).toMatchObject({ httpOnly: true });
        expect(options).not.toHaveProperty('maxAge');
        expect(options).not.toHaveProperty('expires');
      }
    });

    it('sends neither the tokens nor the persistent flag in the body', async () => {
      const { body } = loginWith(true);

      expect(await body).toEqual({
        user: expect.objectContaining({ id: user.id }),
      });
      expect(await body).not.toHaveProperty('tokens');
    });
  });

  describe('LoginDto', () => {
    it('rejects a non-boolean rememberMe', async () => {
      const dto = Object.assign(new LoginDto(), {
        email: user.email,
        password: PASSWORD,
        rememberMe: 'yes',
      });

      const errors = await validate(dto);

      expect(errors.map((e) => e.property)).toEqual(['rememberMe']);
    });
  });
});
