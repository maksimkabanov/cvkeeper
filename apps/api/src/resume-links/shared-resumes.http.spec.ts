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
import { PAGES_AT_ONCE, PAGES_WAITING } from './shared-pages';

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
  let sharingBlockedAt: Date | null = null;
  let address = 0;
  let version = 0;
  /** The version of the profile. */
  let saved = 0;
  let closed = false;

  let restricted = false;

  type Where = {
    code: string;
    updatedAt?: Date;
    profileData?: { updatedAt: Date };
  };
  const findUnique = jest.fn(({ where }: { where: Where }) => {
    const access =
      where.code === MEMBERS || restricted ? 'SIGNED_IN' : 'ANYONE';
    const exists =
      (where.code === MEMBERS || where.code.startsWith('open-')) &&
      (where.updatedAt?.getTime() ?? version) === version &&
      (where.profileData?.updatedAt.getTime() ?? saved) === saved;
    return Promise.resolve(
      exists && !closed
        ? {
            access,
            hidden,
            updatedAt: new Date(version),
            profileData: { content: CONTENT, updatedAt: new Date(saved) },
            templateId: 'classic',
            settings: { language: 'es' },
            createdBy: { sharingBlockedAt },
          }
        : null,
    );
  });

  beforeAll(async () => {
    process.env.JWT_PUBLIC_KEY = keys.publicKey;
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PrismaService)
      .useValue({
        resumeLink: { findUnique },
        $transaction: (queries: Promise<unknown>[]) => Promise.all(queries),
      })
      .compile();
    app = moduleRef.createNestApplication<NestExpressApplication>();
    configureApp(app as unknown as NestExpressApplication);
    await app.init();
  });

  beforeEach(() => {
    hidden = [];
    closed = false;
    restricted = false;
    sharingBlockedAt = null;
    address += 1;
    // Pages made for one test are not those of the next
    version += 1;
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

  it('shows no resume of a user who may not share', async () => {
    await read(OPEN).expect(200);
    renderer.mockClear();

    // The page is made and kept already
    sharingBlockedAt = new Date();
    await read(OPEN).expect(404);
    await read(MEMBERS, tokenFor(300)).expect(404);
    expect(renderer).not.toHaveBeenCalled();
  });

  it.each([404, 500])(
    'answers 503 when the renderer answers %d',
    async (status) => {
      renderer.mockResolvedValue(Response.json({}, { status }));
      await read(OPEN).expect(503);
    },
  );

  it.each([
    ['the link', () => (version += 1)],
    ['the profile', () => (saved += 1)],
  ])('makes the page once until %s changes', async (_what, change) => {
    await read(OPEN).expect(200);
    await read(OPEN).expect(200);
    expect(renderer).toHaveBeenCalledTimes(1);

    change();
    renderer.mockResolvedValue(new Response('<html>Jane Doe</html>'));
    const response = await read(OPEN).expect(200);
    expect(response.body).toEqual({ html: '<html>Jane Doe</html>' });
  });

  it('checks who may read a page that is made already', async () => {
    await read(MEMBERS, tokenFor(300)).expect(200);
    await read(MEMBERS).expect(401);

    closed = true;
    await read(MEMBERS, tokenFor(300)).expect(404);
  });

  it('tries again after a page that could not be made', async () => {
    renderer.mockResolvedValueOnce(Response.json({}, { status: 500 }));
    await read(OPEN).expect(503);
    await read(OPEN).expect(200);
  });

  it('never shows a stranger what was closed to them while they asked', async () => {
    findUnique.mockImplementationOnce(() => {
      const before = {
        access: 'ANYONE',
        updatedAt: new Date(version),
        createdBy: { sharingBlockedAt },
        profileData: { updatedAt: new Date(saved) },
      };
      version += 1;
      restricted = true;
      return Promise.resolve(before as never);
    });
    await read(OPEN).expect(401);
    expect(renderer).not.toHaveBeenCalled();
  });

  it('makes one page for readers who come together, and few pages at once', async () => {
    let finish = () => {};
    const finished = new Promise<void>((resolve) => (finish = resolve));
    let atOnce = 0;
    let most = 0;
    renderer.mockImplementation(async () => {
      atOnce += 1;
      most = Math.max(most, atOnce);
      await finished;
      atOnce -= 1;
      return new Response('<html>Jane</html>');
    });
    const codes = Array.from(
      { length: PAGES_AT_ONCE + PAGES_WAITING },
      (_, index) => `open-${index}`.padEnd(22, '-'),
    );
    // `then` sends the request
    const readers = [...codes, ...codes].map((code) =>
      read(code).then(({ status }) => status),
    );
    // Every reader's link is read, and the content of those whose turn it is
    while (findUnique.mock.calls.length < readers.length + PAGES_AT_ONCE) {
      await new Promise((resolve) => setTimeout(resolve, 5));
    }

    await read(OPEN).expect(503);
    finish();
    expect(await Promise.all(readers)).toEqual(readers.map(() => 200));
    expect(renderer).toHaveBeenCalledTimes(codes.length);
    expect(most).toBe(PAGES_AT_ONCE);
    await read(OPEN).expect(200);
  });

  it('limits how many pages one address opens', async () => {
    for (let count = 0; count < PAGES_PER_MINUTE; count += 1) {
      await read(OPEN).expect(200);
    }
    await read(OPEN).expect(429);

    address += 100;
    await read(OPEN).expect(200);
  });
});
