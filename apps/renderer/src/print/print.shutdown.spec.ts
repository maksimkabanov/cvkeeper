import { generateKeyPairSync } from 'node:crypto';
import type { AddressInfo } from 'node:net';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { getRendererKey } from '@repo/common-auth';
import { AppModule } from '../app.module';
import { configureApp } from '../configure-app';
import { SAMPLE_RESUME } from '../render/sample-resume';
import { PrintBrowser } from './print-browser';

jest.setTimeout(60_000);

describe('stopping the renderer on a deploy', () => {
  const previousKey = process.env.JWT_PUBLIC_KEY;

  beforeAll(() => {
    process.env.JWT_PUBLIC_KEY = generateKeyPairSync('rsa', {
      modulusLength: 2048,
      publicKeyEncoding: { type: 'spki', format: 'pem' },
      privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
    }).publicKey;
  });

  afterAll(() => {
    if (previousKey === undefined) delete process.env.JWT_PUBLIC_KEY;
    else process.env.JWT_PUBLIC_KEY = previousKey;
  });

  it('finishes the running print, then closes Chromium', async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    const app = configureApp(
      moduleRef.createNestApplication<NestExpressApplication>(),
    );
    await app.listen(0, '127.0.0.1');
    const { port } = app.getHttpServer().address() as AddressInfo;
    const chromium = await app.get(PrintBrowser).get();

    const answer = fetch(`http://127.0.0.1:${port}/api/render/pdf`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${getRendererKey()}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ templateId: 'classic', data: SAMPLE_RESUME }),
    });
    while (chromium.contexts().length === 0) {
      await new Promise((resolve) => setTimeout(resolve, 1));
    }
    const closed = app.close();

    const response = await answer;
    expect(response.status).toBe(200);
    const pdf = Buffer.from(await response.arrayBuffer());
    expect(pdf.subarray(0, 5).toString()).toBe('%PDF-');
    await closed;
    expect(chromium.isConnected()).toBe(false);
  });
});
