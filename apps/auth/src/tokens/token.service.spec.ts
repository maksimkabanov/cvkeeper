import { generateKeyPairSync } from 'node:crypto';
import { JwtService } from '@nestjs/jwt';

import { Role } from '../generated/client';
import { PrismaService } from '../prisma.service';
import { TokenService } from './token.service';

const REFRESH_SECRET = 'test-refresh-secret';
const ENV_NAMES = ['JWT_PUBLIC_KEY', 'JWT_PRIVATE_KEY', 'JWT_REFRESH_SECRET'];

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
  deletedAt: null,
  emailHash: null,
  limitsId: null,
  emailChangedAt: null,
  role: Role.USER,
  createdAt: new Date(),
  updatedAt: new Date(),
};

/** Starts a session for a user, the way every sign-in ends. */
function signIn() {
  const prisma = {
    refreshToken: {
      create: jest.fn().mockResolvedValue({}),
    },
  };
  const service = new TokenService(
    prisma as unknown as PrismaService,
    new JwtService({}),
  );
  return service.createSession(createdUser, false);
}

describe('TokenService', () => {
  const saved = Object.fromEntries(
    ENV_NAMES.map((name) => [name, process.env[name]]),
  );

  beforeEach(() => {
    process.env.JWT_PUBLIC_KEY = keys.publicKey;
    process.env.JWT_PRIVATE_KEY = keys.privateKey;
    process.env.JWT_REFRESH_SECRET = REFRESH_SECRET;
  });

  afterAll(() => {
    for (const name of ENV_NAMES) {
      if (saved[name] === undefined) delete process.env[name];
      else process.env[name] = saved[name];
    }
  });

  describe('token signing', () => {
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

  it('issues distinct refresh tokens within the same second', async () => {
    const [first, second] = await Promise.all([signIn(), signIn()]);

    expect(first.tokens.refreshToken).not.toBe(second.tokens.refreshToken);
  });

  it('leaves the password hash out of the session user', async () => {
    const { user } = await signIn();

    expect(user).not.toHaveProperty('passwordHash');
  });
});
