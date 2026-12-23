import { generateKeyPairSync } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { sign } from 'jsonwebtoken';
import request from 'supertest';
import type { App } from 'supertest/types';
import { AppModule } from '../app.module';
import { configureApp } from '../configure-app';
import { PrismaService } from '../prisma.service';
import { PAGES_PER_MINUTE } from './resume-links.module';

/**
 * What a reader of a link gets: the real app with a stand-in for the database
 * and for the renderer. What the owner does is in test/records.e2e-spec.ts.
 */
const keys = generateKeyPairSync('rsa', {
  modulusLength: 2048,
  publicKeyEncoding: { type: 'spki', format: 'pem' },
  privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
});

const tokenFor = (expiresIn: number) =>
  sign({ sub: 'reader', email: 'reader@example.com' }, keys.privateKey, {
    algorithm: 'RS256',
    expiresIn,
  });

const OPEN = 'open-to-anyone-1234567';
const MEMBERS = 'for-signed-in-12345678';

const CONTENT = {
  basics: {
    name: 'Jane',
    email: 'jane@example.com',
    phone: '+34 600 000 000',
    image: 'data:image/png;base64,AAAA',
  },
  work: [{ name: 'Acme' }],
  references: [{ name: 'John' }],
};

describe('/api/shared-resumes/:code', () => {
  let app: INestApplication<App>;
  const previousKey = process.env.JWT_PUBLIC_KEY;
  const renderer = jest.spyOn(globalThis, 'fetch');
  let hidden: string[] = [];
  let address = 0;

  const findUnique = jest.fn(({ where }: { where: { code: string } }) => {
    const access = { [OPEN]: 'ANYONE', [MEMBERS]: 'SIGNED_IN' }[where.code];
    return Promise.resolve(
      access
        ? {
            access,
            hidden,
            content: CONTENT,
            templateId: 'classic',
            settings: { language: 'es' },
          }
        : null,
    );
  });

  beforeAll(async () => {
    process.env.JWT_PUBLIC_KEY = keys.publicKey;
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PrismaService)
      .useValue({ resumeLink: { findUnique } })
      .compile();
    app = moduleRef.createNestApplication<NestExpressApplication>();
    configureApp(app as unknown as NestExpressApplication);
    await app.init();
  });

  beforeEach(() => {
    hidden = [];
    address += 1;
    findUnique.mockClear();
    renderer.mockReset();
    renderer.mockImplementation(() =>
      Promise.resolve(new Response('<html>Jane</html>')),
    );
  });

  afterAll(async () => {
    await app.close();
    renderer.mockRestore();
    if (previousKey === undefined) delete process.env.JWT_PUBLIC_KEY;
    else process.env.JWT_PUBLIC_KEY = previousKey;
  });

  /** Each test reads from an address of its own, as the gateway names it. */
  const read = (code: string, token?: string) => {
    const get = request(app.getHttpServer())
      .get(`/api/shared-resumes/${code}`)
      .set('X-Forwarded-For', `203.0.113.${address}`);
    return token ? get.set('Cookie', `access_token=${token}`) : get;
  };

  const sentToRenderer = () =>
    JSON.parse(renderer.mock.calls[0][1]?.body as string) as {
      data: Record<string, unknown>;
    };

  it('shows an open resume to anyone and lets nobody keep it', async () => {
    const response = await read(OPEN).expect(200);

    expect(response.body).toEqual({ html: '<html>Jane</html>' });
    expect(response.headers['cache-control']).toBe('private, no-store');
    expect(sentToRenderer()).toEqual({
      templateId: 'classic',
      settings: { language: 'es' },
      data: CONTENT,
    });
  });

  it('shows an open resume to a reader whose session is over', async () => {
    await read(OPEN, tokenFor(-10)).expect(200);
  });

  it('shows a resume for signed-in users to them only', async () => {
    await read(MEMBERS).expect(401);
    await read(MEMBERS, tokenFor(-10)).expect(401);
    expect(renderer).not.toHaveBeenCalled();

    await read(MEMBERS, tokenFor(300)).expect(200);
  });

  it.each([
    ['phone', { basics: { ...CONTENT.basics, phone: undefined } }],
    ['email', { basics: { ...CONTENT.basics, email: undefined } }],
    ['photo', { basics: { ...CONTENT.basics, image: undefined } }],
    ['references', { references: undefined }],
  ])('cuts a hidden %s out before the page is made', async (part, without) => {
    hidden = [part];
    await read(OPEN).expect(200);
    expect(sentToRenderer().data).toEqual(
      JSON.parse(JSON.stringify({ ...CONTENT, ...without })),
    );
  });

  it('answers 404 for a link that is not there', async () => {
    await read('closed-link-1234567890').expect(404);
    // Postgres would refuse this one with an error
    await read('%00').expect(404);
    expect(renderer).not.toHaveBeenCalled();
  });

  it.each([404, 500])(
    'answers 503 when the renderer answers %d',
    async (status) => {
      renderer.mockResolvedValue(Response.json({}, { status }));
      await read(OPEN).expect(503);
    },
  );

  it('limits how many pages one address opens', async () => {
    for (let count = 0; count < PAGES_PER_MINUTE; count += 1) {
      await read(OPEN).expect(200);
    }
    await read(OPEN).expect(429);

    address += 100;
    await read(OPEN).expect(200);
  });
});
