import { generateKeyPairSync } from 'node:crypto';
import { Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { reportError } from '@repo/error-reporting';

import { createFakePrisma } from '../../test/fake-prisma';
import {
  AccountDeliveryService,
  readApiInternalUrl,
} from './account-delivery.service';

jest.mock('@repo/error-reporting', () => ({ reportError: jest.fn() }));

const keys = generateKeyPairSync('rsa', {
  modulusLength: 2048,
  publicKeyEncoding: { type: 'spki', format: 'pem' },
  privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
});

describe('AccountDeliveryService', () => {
  const savedKey = process.env.JWT_PRIVATE_KEY;
  const jwt = new JwtService({});
  let fetchMock: jest.SpiedFunction<typeof fetch>;
  let fake: ReturnType<typeof createFakePrisma>['fake'];
  let service: AccountDeliveryService;

  beforeEach(async () => {
    process.env.JWT_PRIVATE_KEY = keys.privateKey;
    jest.spyOn(Logger.prototype, 'warn').mockImplementation();
    fetchMock = jest.spyOn(globalThis, 'fetch');
    const created = createFakePrisma();
    fake = created.fake;
    service = new AccountDeliveryService(created.prisma, jwt);
    await fake.accountDeletion.create({ data: { userId: 'user-1' } });
    await fake.accountDeletion.create({ data: { userId: 'user-2' } });
  });

  afterEach(() => {
    jest.restoreAllMocks();
    if (savedKey === undefined) delete process.env.JWT_PRIVATE_KEY;
    else process.env.JWT_PRIVATE_KEY = savedKey;
  });

  const pending = () => fake.accountDeletion.rows.map((row) => row.userId);
  const answer = (status: number) =>
    Promise.resolve(new Response(null, { status }));

  it('orders the deletion with a short-lived token for that user', async () => {
    fetchMock.mockImplementation(() => answer(204));
    await service.deliver('user-1');

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('http://127.0.0.1:3002/internal/user-data');
    expect(init?.method).toBe('DELETE');
    const token = new Headers(init?.headers)
      .get('Authorization')!
      .replace('Bearer ', '');
    const payload = jwt.verify<{ sub: string; iat: number; exp: number }>(
      token,
      {
        publicKey: keys.publicKey,
        algorithms: ['RS256'],
        audience: 'account-deletion',
      },
    );
    expect(payload.sub).toBe('user-1');
    expect(payload.exp - payload.iat).toBe(60);
    expect(pending()).toEqual(['user-2']);
  });

  it('keeps what failed for the next run and goes on with the rest', async () => {
    fetchMock
      .mockRejectedValueOnce(new Error('connection refused'))
      .mockImplementation(() => answer(204));
    await service.deliverPending();
    expect(pending()).toEqual(['user-1']);
    expect(reportError).toHaveBeenCalledWith(expect.any(Error), {
      operation: 'delete-user-data',
    });

    await service.deliverPending();
    expect(pending()).toEqual([]);
  });

  it('does not take an error answer for a confirmation', async () => {
    fetchMock.mockImplementation(() => answer(404));
    await service.deliverPending();
    expect(pending()).toEqual(['user-1', 'user-2']);
  });

  it('delivers on start and then every minute', () => {
    jest.useFakeTimers();
    try {
      const run = jest.spyOn(service, 'deliverPending').mockResolvedValue();
      service.onApplicationBootstrap();
      expect(run).toHaveBeenCalledTimes(1);
      jest.advanceTimersByTime(60_000);
      expect(run).toHaveBeenCalledTimes(2);
      service.onModuleDestroy();
      jest.advanceTimersByTime(60_000);
      expect(run).toHaveBeenCalledTimes(2);
    } finally {
      jest.useRealTimers();
    }
  });
});

describe('readApiInternalUrl', () => {
  it('is required in production and has a local default elsewhere', () => {
    expect(() => readApiInternalUrl({ NODE_ENV: 'production' })).toThrow(
      'API_INTERNAL_URL',
    );
    expect(readApiInternalUrl({})).toBe('http://127.0.0.1:3002');
    expect(readApiInternalUrl({ API_INTERNAL_URL: 'http://api:3002/' })).toBe(
      'http://api:3002',
    );
  });
});
