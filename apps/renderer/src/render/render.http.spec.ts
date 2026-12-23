import { generateKeyPairSync } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { getRendererKey } from '@repo/common-auth';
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

const KEY = `Bearer ${getRendererKey()}`;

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
      .set('Authorization', KEY)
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

  it('takes an access token for the api of the previous release', async () => {
    const printHtml = jest
      .spyOn(app.get(PrintService), 'printHtml')
      .mockResolvedValue({ pdf: Buffer.from('%PDF-'), pages: 1 });
    await request(server())
      .post('/api/render/pdf')
      .set('Authorization', `Bearer ${token()}`)
      .send({ templateId: 'classic', data: {} })
      .expect(200);
    printHtml.mockRestore();
  });

  it('prints for nobody with a wrong key', async () => {
    for (const authorization of ['', 'Bearer wrong', getRendererKey()]) {
      await request(server())
        .post('/api/render/pdf')
        .set('Authorization', authorization)
        .send({ templateId: 'classic', data: {} })
        .expect(401);
    }
    // The key opens nothing else
    await request(server())
      .get('/api/render/sample')
      .set('Authorization', KEY)
      .expect(401);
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
      .set('Authorization', KEY)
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

  it('takes null for an order as none', async () => {
    await request(server())
      .post('/api/render/preview')
      .set('Authorization', `Bearer ${token()}`)
      .send({
        templateId: 'classic',
        settings: { sectionOrder: null },
        data: {},
      })
      .expect(200);
  });

  it.each([['work'], [['work', 'work']], [['work', 'hobbies']]])(
    'rejects %j as the order of sections',
    async (sectionOrder) => {
      await request(server())
        .post('/api/render/preview')
        .set('Authorization', `Bearer ${token()}`)
        .send({ templateId: 'classic', settings: { sectionOrder }, data: {} })
        .expect(400);
    },
  );

  it('marks a preview for editing, but not a print', async () => {
    const body = {
      templateId: 'simple',
      data: { basics: { name: 'Jane' } },
      editable: true,
    };
    const preview = await request(server())
      .post('/api/render/preview')
      .set('Authorization', `Bearer ${token()}`)
      .send(body)
      .expect(200);
    expect(preview.text).toContain(
      'data-edit="basics" data-edit-fields="name"',
    );
    await request(server())
      .post('/api/render/pdf')
      .set('Authorization', KEY)
      .send(body)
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
