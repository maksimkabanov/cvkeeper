import { JwtService } from '@nestjs/jwt';
import {
  CommonJwtRefreshStrategy,
  CommonJwtStrategy,
  getRequiredSecret,
} from '@repo/common-auth';

import { AuthService } from './app.service';
import { PrismaService } from './prisma.service';

const ACCESS_SECRET = 'test-access-secret';
const REFRESH_SECRET = 'test-refresh-secret';

const createdUser = {
  id: 'user-1',
  email: 'user@example.com',
  name: 'Test User',
  passwordHash: 'hash',
  createdAt: new Date(),
  updatedAt: new Date(),
};

function createService(): AuthService {
  const prisma = {
    user: {
      findUnique: jest.fn().mockResolvedValue(null),
      create: jest.fn().mockResolvedValue(createdUser),
    },
    refreshToken: {
      create: jest.fn().mockResolvedValue({}),
    },
  };
  return new AuthService(
    prisma as unknown as PrismaService,
    new JwtService({}),
  );
}

const registerDto = {
  email: createdUser.email,
  name: createdUser.name,
  password: 'password123',
};

describe('JWT secrets', () => {
  const saved = {
    access: process.env.JWT_SECRET,
    refresh: process.env.JWT_REFRESH_SECRET,
  };

  function restore(name: string, value: string | undefined) {
    if (value === undefined) delete process.env[name];
    else process.env[name] = value;
  }

  beforeEach(() => {
    process.env.JWT_SECRET = ACCESS_SECRET;
    process.env.JWT_REFRESH_SECRET = REFRESH_SECRET;
  });

  afterAll(() => {
    restore('JWT_SECRET', saved.access);
    restore('JWT_REFRESH_SECRET', saved.refresh);
  });

  describe('getRequiredSecret', () => {
    it('returns the configured value', () => {
      expect(getRequiredSecret('JWT_SECRET')).toBe(ACCESS_SECRET);
    });

    it.each([
      ['unset', undefined],
      ['empty', ''],
      ['blank', '   '],
    ])('throws when the variable is %s', (_label, value) => {
      restore('JWT_SECRET', value);
      expect(() => getRequiredSecret('JWT_SECRET')).toThrow(
        'Environment variable JWT_SECRET is required',
      );
    });
  });

  describe('verification strategies', () => {
    it('refuse to start without JWT_SECRET', () => {
      delete process.env.JWT_SECRET;
      expect(() => new CommonJwtStrategy()).toThrow('JWT_SECRET');
    });

    it('refuse to start without JWT_REFRESH_SECRET', () => {
      delete process.env.JWT_REFRESH_SECRET;
      expect(() => new CommonJwtRefreshStrategy()).toThrow(
        'JWT_REFRESH_SECRET',
      );
    });
  });

  describe('AuthService token signing', () => {
    it('signs tokens with the configured secrets', async () => {
      const { tokens } = await createService().register(registerDto);
      const jwt = new JwtService({});

      const access = await jwt.verifyAsync<{ sub: string }>(
        tokens.accessToken,
        { secret: ACCESS_SECRET },
      );
      const refresh = await jwt.verifyAsync<{ sub: string }>(
        tokens.refreshToken,
        { secret: REFRESH_SECRET },
      );

      expect(access.sub).toBe(createdUser.id);
      expect(refresh.sub).toBe(createdUser.id);
    });

    it('does not accept an access token as a refresh token', async () => {
      const { tokens } = await createService().register(registerDto);

      await expect(
        new JwtService({}).verifyAsync(tokens.accessToken, {
          secret: REFRESH_SECRET,
        }),
      ).rejects.toThrow();
    });

    it('fails instead of signing with a default secret', async () => {
      delete process.env.JWT_SECRET;

      await expect(createService().register(registerDto)).rejects.toThrow(
        'JWT_SECRET',
      );
    });
  });
});
