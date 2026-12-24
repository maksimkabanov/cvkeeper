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
    if (previousKey === undefined) delete process.env.JWT_PUBLIC_KEY;
    else process.env.JWT_PUBLIC_KEY = previousKey;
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

  it('shows how long a job lasted when asked to', async () => {
    const response = await request(server())
      .post('/api/render/preview')
      .set('Authorization', `Bearer ${token()}`)
      .send({
        templateId: 'classic',
        settings: { showDuration: true },
        data: {
          work: [{ name: 'Acme', startDate: '2021-04', endDate: '2023-03' }],
        },
      })
      .expect(200);
    expect(response.text).toContain('Apr 2021 - Mar 2023 · 2\u00a0years');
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

  it.each([
    ['of another kind', 'data:image/svg+xml;base64,PHN2Zy8+'],
    ['from the network', 'https://example.com/logo.png'],
  ])('takes no logo %s', async (_kind, logo) => {
    await request(server())
      .post('/api/render/preview')
      .set('Authorization', `Bearer ${token()}`)
      .send({ templateId: 'classic', data: {}, brand: { name: 'Acme', logo } })
      .expect(400);
  });

  it('prints for nobody without the key', async () => {
    for (const authorization of [
      '',
      'Bearer wrong',
      getRendererKey(),
      `Bearer ${token()}`,
    ]) {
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

  it('renders a shared page for the key of the api only', async () => {
    const ask = (authorization: string, extra: object = {}) =>
      request(server())
        .post('/api/render/shared')
        .set('Authorization', authorization)
        .send({ templateId: 'classic', data: SAMPLE_RESUME, ...extra });

    const response = await ask(KEY).expect(200);
    expect(response.headers['content-type']).toMatch(/^text\/html/);
    expect(response.text).toContain('Alex Morgan');

    await ask(`Bearer ${token()}`).expect(401);
    await ask('').expect(401);
    await ask(KEY, { editable: true }).expect(400);
    await ask(KEY, { templateId: 'missing' }).expect(404);
  });

  it('draws a card for the key of the api only', async () => {
    const ask = (authorization: string, templateId = 'classic') =>
      request(server())
        .post('/api/render/card')
        .set('Authorization', authorization)
        .send({ templateId, data: SAMPLE_RESUME });

    const response = await ask(KEY).expect(200);
    expect(response.headers['content-type']).toBe('image/jpeg');

    await ask(`Bearer ${token()}`).expect(401);
    await ask('').expect(401);
    await ask(KEY, 'missing').expect(404);
  });

  it('serves the sample resume', async () => {
    const response = await request(server())
      .get('/api/render/sample')
      .set('Authorization', `Bearer ${token()}`)
      .expect(200);
    expect(response.body).toEqual(SAMPLE_RESUME);
  });

  it.each([
    ['post', 'preview'],
    ['post', 'pdf'],
    ['get', 'templates'],
    ['get', 'sample'],
  ] as const)('requires a valid token to %s %s', async (method, path) => {
    await request(server())
      [method](`/api/render/${path}`)
      .send(method === 'post' ? { templateId: 'classic', data: {} } : undefined)
      .expect(401);
  });

  const withSettings = (settings: object) => ({
    templateId: 'classic',
    data: {},
    settings,
  });
  it.each([
    ['no data', { templateId: 'classic' }],
    ['data that is a list', { templateId: 'classic', data: [] }],
    ['an unknown field', { templateId: 'classic', data: {}, extra: 1 }],
    ['a colour that is not #rrggbb', withSettings({ accentColor: 'red' })],
    ['an unknown language', withSettings({ language: 'de' })],
    ['an unknown font', withSettings({ font: 'comic' })],
    ['an order that is no list', withSettings({ sectionOrder: 'work' })],
    [
      'an order with a section twice',
      withSettings({ sectionOrder: ['work', 'work'] }),
    ],
    [
      'an order with an unknown section',
      withSettings({ sectionOrder: ['work', 'hobbies'] }),
    ],
  ])('rejects %s', async (_name, body) => {
    await request(server())
      .post('/api/render/preview')
      .set('Authorization', `Bearer ${token()}`)
      .send(body)
      .expect(400);
  });

  it.each([
    ['preview', () => `Bearer ${token()}`],
    ['pdf', () => KEY],
  ])('answers 404 for a %s with an unknown template', async (path, key) => {
    await request(server())
      .post(`/api/render/${path}`)
      .set('Authorization', key())
      .send({ templateId: 'missing', data: {} })
      .expect(404);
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
