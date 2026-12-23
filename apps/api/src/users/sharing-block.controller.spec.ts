import { generateKeyPairSync } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { CommonAuthModule } from '@repo/common-auth';
import { sign } from 'jsonwebtoken';
import request from 'supertest';
import type { App } from 'supertest/types';
import { SharingBlockController } from './sharing-block.controller';
import { UsersService } from './users.service';

const keys = generateKeyPairSync('rsa', {
  modulusLength: 2048,
  publicKeyEncoding: { type: 'spki', format: 'pem' },
  privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
});

describe('/internal/sharing-block', () => {
  const savedKey = process.env.JWT_PUBLIC_KEY;
  const setSharingBlocked = jest.fn(() => Promise.resolve());
  let app: INestApplication<App>;

  beforeAll(async () => {
    process.env.JWT_PUBLIC_KEY = keys.publicKey;
    const moduleRef = await Test.createTestingModule({
      imports: [CommonAuthModule],
      controllers: [SharingBlockController],
      providers: [{ provide: UsersService, useValue: { setSharingBlocked } }],
    }).compile();
    app = moduleRef.createNestApplication();
    await app.init();
  });

  beforeEach(() => setSharingBlocked.mockClear());

  afterAll(async () => {
    await app.close();
    if (savedKey === undefined) delete process.env.JWT_PUBLIC_KEY;
    else process.env.JWT_PUBLIC_KEY = savedKey;
  });

  const order = (method: 'put' | 'delete', audience?: string) =>
    request(app.getHttpServer())
      [method]('/internal/sharing-block')
      .set(
        'Authorization',
        `Bearer ${sign({}, keys.privateKey, {
          algorithm: 'RS256',
          subject: 'user-1',
          expiresIn: '1m',
          ...(audience && { audience }),
        })}`,
      );

  it.each([
    ['put', true],
    ['delete', false],
  ] as const)('%s sets the block to %s', async (method, blocked) => {
    await order(method, 'sharing-block').expect(204);
    expect(setSharingBlocked).toHaveBeenCalledWith('user-1', blocked);
  });

  it('takes neither an access token nor a token for something else', async () => {
    await order('delete').expect(401);
    await order('delete', 'limits-reset').expect(401);
    expect(setSharingBlocked).not.toHaveBeenCalled();
  });
});
