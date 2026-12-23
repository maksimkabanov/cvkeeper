import { generateKeyPairSync } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { CommonAuthModule } from '@repo/common-auth';
import { sign } from 'jsonwebtoken';
import request from 'supertest';
import type { App } from 'supertest/types';
import { Entitlements } from './entitlements.service';
import { LimitsController } from './limits.controller';

const keys = generateKeyPairSync('rsa', {
  modulusLength: 2048,
  publicKeyEncoding: { type: 'spki', format: 'pem' },
  privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
});

describe('DELETE /internal/usage', () => {
  const savedKey = process.env.JWT_PUBLIC_KEY;
  const reset = jest.fn(() => Promise.resolve());
  let app: INestApplication<App>;

  beforeAll(async () => {
    process.env.JWT_PUBLIC_KEY = keys.publicKey;
    const moduleRef = await Test.createTestingModule({
      imports: [CommonAuthModule],
      controllers: [LimitsController],
      providers: [{ provide: Entitlements, useValue: { reset } }],
    }).compile();
    app = moduleRef.createNestApplication();
    await app.init();
  });

  beforeEach(() => reset.mockClear());

  afterAll(async () => {
    await app.close();
    if (savedKey === undefined) delete process.env.JWT_PUBLIC_KEY;
    else process.env.JWT_PUBLIC_KEY = savedKey;
  });

  const resetWith = (audience?: string) =>
    request(app.getHttpServer())
      .delete('/internal/usage')
      .set(
        'Authorization',
        `Bearer ${sign({}, keys.privateKey, {
          algorithm: 'RS256',
          subject: 'user-1',
          expiresIn: '1m',
          ...(audience && { audience }),
        })}`,
      );

  it('resets the limits the token names', async () => {
    await resetWith('limits-reset').expect(204);
    expect(reset).toHaveBeenCalledWith('user-1');
  });

  it('takes neither an access token nor a token for something else', async () => {
    await resetWith().expect(401);
    await resetWith('account-deletion').expect(401);
    await request(app.getHttpServer()).delete('/internal/usage').expect(401);
    expect(reset).not.toHaveBeenCalled();
  });
});
