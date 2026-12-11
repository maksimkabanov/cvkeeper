import { generateKeyPairSync } from 'node:crypto';
import { JwtService } from '@nestjs/jwt';
import {
  CommonJwtStrategy,
  getJwtPrivateKey,
  getJwtPublicKey,
  getRequiredSecret,
} from '@repo/common-auth';

import { AuthService } from './app.service';
import { EmailCodeService } from './email-codes/email-code.service';
import { MailService } from './mail/mail.service';
import { JwtRefreshStrategy } from './jwt-refresh.strategy';
import { PrismaService } from './prisma.service';

const REFRESH_SECRET = 'test-refresh-secret';

function rsaKeyPair() {
  return generateKeyPairSync('rsa', {
    modulusLength: 2048,
    publicKeyEncoding: { type: 'spki', format: 'pem' },
    privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
  });
}

const keys = rsaKeyPair();
const otherKeys = rsaKeyPair();

const createdUser = {
  id: 'user-1',
  email: 'user@example.com',
  name: 'Test User',
  passwordHash: 'hash',
  emailVerified: new Date(),
  createdAt: new Date(),
  updatedAt: new Date(),
};

/** Signs in the way a new user does: by confirming the email code. */
function signIn() {
  const prisma = {
    user: {
      findUnique: jest
        .fn()
        .mockResolvedValue({ ...createdUser, emailVerified: null }),
      update: jest.fn().mockResolvedValue(createdUser),
    },
    refreshToken: {
      create: jest.fn().mockResolvedValue({}),
    },
  };
  const emailCodes = { consume: jest.fn().mockResolvedValue(true) };
  const service = new AuthService(
    prisma as unknown as PrismaService,
    new JwtService({}),
    emailCodes as unknown as EmailCodeService,
    {} as MailService,
  );
  return service.verifyEmail({ email: createdUser.email, code: '123456' });
}

const ENV_NAMES = ['JWT_PUBLIC_KEY', 'JWT_PRIVATE_KEY', 'JWT_REFRESH_SECRET'];

describe('JWT keys', () => {
  const saved = Object.fromEntries(
    ENV_NAMES.map((name) => [name, process.env[name]]),
  );

  function restore(name: string, value: string | undefined) {
    if (value === undefined) delete process.env[name];
    else process.env[name] = value;
  }

  beforeEach(() => {
    process.env.JWT_PUBLIC_KEY = keys.publicKey;
    process.env.JWT_PRIVATE_KEY = keys.privateKey;
    process.env.JWT_REFRESH_SECRET = REFRESH_SECRET;
  });

  afterAll(() => {
    for (const name of ENV_NAMES) restore(name, saved[name]);
  });

  describe('getRequiredSecret', () => {
    it('returns the configured value', () => {
      expect(getRequiredSecret('JWT_REFRESH_SECRET')).toBe(REFRESH_SECRET);
    });

    it.each([
      ['unset', undefined],
      ['empty', ''],
      ['blank', '   '],
    ])('throws when the variable is %s', (_label, value) => {
      restore('JWT_REFRESH_SECRET', value);
      expect(() => getRequiredSecret('JWT_REFRESH_SECRET')).toThrow(
        'Environment variable JWT_REFRESH_SECRET is required',
      );
    });
  });

  describe('PEM keys from the environment', () => {
    it('accepts keys written on one line with escaped line breaks', () => {
      process.env.JWT_PUBLIC_KEY = keys.publicKey.replace(/\n/g, '\\n');
      process.env.JWT_PRIVATE_KEY = keys.privateKey.replace(/\n/g, '\\n');

      expect(getJwtPublicKey()).toBe(keys.publicKey.trim());
      expect(getJwtPrivateKey()).toBe(keys.privateKey.trim());
    });

    it('refuses a private key in place of the public key', () => {
      process.env.JWT_PUBLIC_KEY = keys.privateKey;
      expect(() => getJwtPublicKey()).toThrow('holds a private key');
    });

    it('refuses a value that is not a PEM key', () => {
      process.env.JWT_PUBLIC_KEY = 'not-a-key';
      process.env.JWT_PRIVATE_KEY = 'not-a-key';

      expect(() => getJwtPublicKey()).toThrow('not a valid PEM public key');
      expect(() => getJwtPrivateKey()).toThrow('not a valid PEM private key');
    });

    it('refuses a non-RSA key', () => {
      const ec = generateKeyPairSync('ec', {
        namedCurve: 'P-256',
        publicKeyEncoding: { type: 'spki', format: 'pem' },
        privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
      });
      process.env.JWT_PUBLIC_KEY = ec.publicKey;
      process.env.JWT_PRIVATE_KEY = ec.privateKey;

      expect(() => getJwtPublicKey()).toThrow('must be an RSA key');
      expect(() => getJwtPrivateKey()).toThrow('must be an RSA key');
    });
  });

  describe('verification strategies', () => {
    it('access strategy refuses to start without JWT_PUBLIC_KEY', () => {
      delete process.env.JWT_PUBLIC_KEY;
      expect(() => new CommonJwtStrategy()).toThrow('JWT_PUBLIC_KEY');
    });

    it('access strategy does not need the private key', () => {
      delete process.env.JWT_PRIVATE_KEY;
      expect(() => new CommonJwtStrategy()).not.toThrow();
    });

    it('refresh strategy refuses to start without JWT_REFRESH_SECRET', () => {
      delete process.env.JWT_REFRESH_SECRET;
      expect(() => new JwtRefreshStrategy()).toThrow('JWT_REFRESH_SECRET');
    });
  });

  describe('AuthService token signing', () => {
    const jwt = new JwtService({});

    it('signs the access token with RS256 and the private key', async () => {
      const { tokens } = await signIn();

      expect(jwt.decode(tokens.accessToken, { complete: true })).toMatchObject({
        header: { alg: 'RS256' },
      });
      const access = await jwt.verifyAsync<{ sub: string }>(
        tokens.accessToken,
        { publicKey: keys.publicKey, algorithms: ['RS256'] },
      );
      expect(access.sub).toBe(createdUser.id);
    });

    it('produces access tokens that another key pair cannot verify', async () => {
      const { tokens } = await signIn();

      await expect(
        jwt.verifyAsync(tokens.accessToken, {
          publicKey: otherKeys.publicKey,
          algorithms: ['RS256'],
        }),
      ).rejects.toThrow();
    });

    it('signs the refresh token with the auth-only HS256 secret', async () => {
      const { tokens } = await signIn();

      const refresh = await jwt.verifyAsync<{ sub: string }>(
        tokens.refreshToken,
        { secret: REFRESH_SECRET, algorithms: ['HS256'] },
      );
      expect(refresh.sub).toBe(createdUser.id);
    });

    it('does not accept an access token as a refresh token', async () => {
      const { tokens } = await signIn();

      await expect(
        jwt.verifyAsync(tokens.accessToken, {
          secret: REFRESH_SECRET,
          algorithms: ['HS256'],
        }),
      ).rejects.toThrow();
    });

    it('fails instead of signing without a private key', async () => {
      delete process.env.JWT_PRIVATE_KEY;

      await expect(signIn()).rejects.toThrow('JWT_PRIVATE_KEY');
    });
  });
});
