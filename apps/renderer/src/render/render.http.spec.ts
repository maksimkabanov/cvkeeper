import { generateKeyPairSync } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { sign } from 'jsonwebtoken';
import request from 'supertest';
import type { App } from 'supertest/types';
import { AppModule } from '../app.module';
import { configureApp } from '../configure-app';
import { PrintService } from '../print/print.service';
import { SAMPLE_RESUME } from './sample-resume';

// The hooks too: closing the app waits for the Chromium that printed
jest.setTimeout(60_000);

/** Boots the real app; the test stands in for auth and signs tokens. */
const keys = generateKeyPairSync('rsa', {
  modulusLength: 2048,
  publicKeyEncoding: { type: 'spki', format: 'pem' },
  privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
});

const token = (userId = 'user-a') =>
  sign({ sub: userId, email: `${userId}@example.com` }, keys.privateKey, {
    algorithm: 'RS256',
    expiresIn: 300,
  });

describe('renderer HTTP', () => {
  let app: INestApplication<App>;
  const previousKey = process.env.JWT_PUBLIC_KEY;

  beforeAll(async () => {
    process.env.JWT_PUBLIC_KEY = keys.publicKey;
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication<NestExpressApplication>();
    configureApp(app as unknown as NestExpressApplication);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
    process.env.JWT_PUBLIC_KEY = previousKey;
  });

  const server = () => app.getHttpServer();

  it('lists templates with their names and the settings they offer', async () => {
    const response = await request(server())
      .get('/api/render/templates')
      .set('Authorization', `Bearer ${token()}`)
      .expect(200);
    expect(response.body).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: 'classic',
          locales: expect.objectContaining({
            en: expect.objectContaining({ name: 'Classic' }),
            ru: expect.objectContaining({ name: 'Классический' }),
          }),
          settings: expect.objectContaining({ showPhoto: true }),
        }),
      ]),
    );
  });

  it('renders a preview as HTML', async () => {
    const response = await request(server())
      .post('/api/render/preview')
      .set('Cookie', `access_token=${token()}`)
      .send({ templateId: 'highlight', data: SAMPLE_RESUME })
      .expect(200);
    expect(response.headers['content-type']).toMatch(/^text\/html/);
    expect(response.headers['cache-control']).toContain('no-transform');
    expect(response.text).toContain('Alex Morgan');
  });

  it('prints a resume to PDF', async () => {
    const response = await request(server())
      .post('/api/render/pdf')
      .set('Cookie', `access_token=${token()}`)
      .send({ templateId: 'classic', data: SAMPLE_RESUME })
      .buffer(true)
      .parse((res, done) => {
        const chunks: Buffer[] = [];
        res.on('data', (chunk: Buffer) => chunks.push(chunk));
        res.on('end', () => done(null, Buffer.concat(chunks)));
      })
      .expect(200);
    expect(response.headers['content-type']).toBe('application/pdf');
    expect(response.headers['content-disposition']).toBe(
      `attachment; filename="Alex Morgan.pdf"; filename*=UTF-8''Alex%20Morgan.pdf`,
    );
    expect((response.body as Buffer).subarray(0, 5).toString()).toBe('%PDF-');
  });

  it('tells a user with too many prints when to try again', async () => {
    let finish!: () => void;
    const finished = new Promise<void>((resolve) => (finish = resolve));
    const printHtml = jest
      .spyOn(app.get(PrintService), 'printHtml')
      .mockImplementation(async () => {
        await finished;
        return { pdf: Buffer.from('%PDF-'), pages: 1 };
      });
    const print = async (userId: string) =>
      request(server())
        .post('/api/render/pdf')
        .set('Cookie', `access_token=${token(userId)}`)
        .send({ templateId: 'classic', data: {} });

    // One runs, three wait, and whichever comes fifth is refused.
    const prints = Array.from({ length: 5 }, () => print('user-b'));
    const refused = await Promise.race(prints);
    expect(refused.status).toBe(429);
    expect(Number(refused.headers['retry-after'])).toBeGreaterThan(0);
    expect(refused.body).toMatchObject({ statusCode: 429 });

    // Another user still gets a place.
    const other = print('user-c');
    finish();
    expect((await other).status).toBe(200);
    const statuses = (await Promise.all(prints)).map(({ status }) => status);
    expect(statuses.sort()).toEqual([200, 200, 200, 200, 429]);
    printHtml.mockRestore();
  });

  it('serves the sample resume', async () => {
    const response = await request(server())
      .get('/api/render/sample')
      .set('Authorization', `Bearer ${token()}`)
      .expect(200);
    expect(response.body).toEqual(SAMPLE_RESUME);
  });

  it('requires a valid token', async () => {
    await request(server())
      .post('/api/render/preview')
      .send({ templateId: 'classic', data: {} })
      .expect(401);
    await request(server())
      .post('/api/render/pdf')
      .send({ templateId: 'classic', data: {} })
      .expect(401);
    await request(server()).get('/api/render/templates').expect(401);
    await request(server()).get('/api/render/sample').expect(401);
  });

  it('validates the request', async () => {
    const send = (body: object) =>
      request(server())
        .post('/api/render/preview')
        .set('Authorization', `Bearer ${token()}`)
        .send(body);
    await send({ templateId: 'classic' }).expect(400);
    await send({ templateId: 'classic', data: [] }).expect(400);
    await send({
      templateId: 'classic',
      data: {},
      settings: { accentColor: 'red' },
    }).expect(400);
    await send({
      templateId: 'classic',
      data: {},
      settings: { language: 'de' },
    }).expect(400);
    await send({ templateId: 'classic', data: {}, extra: 1 }).expect(400);
    await send({ templateId: 'missing', data: {} }).expect(404);
    await request(server())
      .post('/api/render/pdf')
      .set('Authorization', `Bearer ${token()}`)
      .send({ templateId: 'missing', data: {} })
      .expect(404);
  });

  it('rejects an unknown font', async () => {
    await request(server())
      .post('/api/render/preview')
      .set('Authorization', `Bearer ${token()}`)
      .send({ templateId: 'classic', settings: { font: 'comic' }, data: {} })
      .expect(400);
  });

  it('serves template fonts to the sandboxed preview', async () => {
    const response = await request(server())
      .get('/api/render/fonts/roboto/roboto-latin-400-normal.woff2')
      .expect(200);
    expect(response.headers['access-control-allow-origin']).toBe('*');
    expect(response.headers['content-type']).toBe('font/woff2');
    await request(server())
      .get('/api/render/fonts/roboto/missing.woff2')
      .expect(404);
  });
});
