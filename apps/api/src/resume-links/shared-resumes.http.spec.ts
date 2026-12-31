import { generateKeyPairSync, randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { sign } from 'jsonwebtoken';
import request from 'supertest';
import type { App } from 'supertest/types';
import { AppModule } from '../app.module';
import { configureApp } from '../configure-app';
import { PrismaService } from '../prisma.service';
import { PAGES_PER_MINUTE } from './pages-per-minute';
import { PAGES_AT_ONCE } from './page-queue';
import { PageTickets, type Ticket } from './page-tickets';
import { SharedPrintQueue } from './shared-print-queue';

/**
 * What a reader of a link gets: the real app with a stand-in for the database
 * and for the renderer. What the owner does is in test/records.e2e-spec.ts, but
 * for the check of what they send.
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

/** The table of tickets; its SQL is tested in test/page-queue.e2e-spec.ts. */
class TicketsInMemory implements Pick<PageTickets, keyof PageTickets> {
  private readonly line = new Map<string, { page: string; made: boolean }>();

  enter({ id, page }: Ticket) {
    const place = this.line.get(id);
    this.line.set(id, { page, made: place?.made ?? false });
    return Promise.resolve(place ? ('known' as const) : ('new' as const));
  }

  claim(ids: string[], atOnce: number) {
    const made = [...this.line.values()].filter((place) => place.made);
    const next = [...this.line].find(
      ([id, place]) =>
        ids.includes(id) &&
        !place.made &&
        !made.some(({ page }) => page === place.page),
    );
    if (!next || made.length >= atOnce) return Promise.resolve(undefined);
    next[1].made = true;
    return Promise.resolve(next[0]);
  }

  missing(ids: string[]) {
    return Promise.resolve(ids.filter((id) => !this.line.has(id)));
  }

  leave(id: string, _request: string, keptMs: number) {
    if (keptMs === 0) this.line.delete(id);
    return Promise.resolve();
  }

  giveBack(id: string) {
    const place = this.line.get(id);
    if (place) place.made = false;
    return Promise.resolve();
  }

  remove(id: string) {
    this.line.delete(id);
    return Promise.resolve();
  }

  pagesAhead(id: string) {
    return Promise.resolve([...this.line.keys()].indexOf(id));
  }
}

describe('/api/shared-resumes/:code', () => {
  let app: INestApplication<App>;
  const previousKey = process.env.JWT_PUBLIC_KEY;
  const renderer = jest.spyOn(globalThis, 'fetch');
  /** The queue of PDFs; tested in test/shared-print-queue.e2e-spec.ts. */
  const find = jest.fn();
  const pdf = jest.fn();
  let content: object = CONTENT;
  let hidden: string[] = [];
  /** Of an anonymous link of a company; undefined of others. */
  let alias: string | undefined;
  let sharingBlockedAt: Date | null = null;
  let address = 0;
  let version = 0;
  /** The version of the profile. */
  let saved = 0;
  let closed = false;

  let restricted = false;

  type Where = {
    code?: string;
    id?: string;
    handleName_name?: { handleName: string; name: string };
    updatedAt?: Date;
    profileData?: { updatedAt: Date };
  };
  const findUnique = jest.fn(({ where }: { where: Where }) => {
    const named = where.handleName_name;
    const id =
      named?.handleName === 'jane-doe' && named.name === 'backend'
        ? OPEN
        : (where.code ?? where.id ?? '');
    const access = id === MEMBERS || restricted ? 'SIGNED_IN' : 'ANYONE';
    const exists =
      (id === MEMBERS || id.startsWith('open-')) &&
      (where.updatedAt?.getTime() ?? version) === version &&
      (where.profileData?.updatedAt.getTime() ?? saved) === saved;
    return Promise.resolve(
      exists && !closed
        ? {
            id,
            access,
            hidden,
            anonymous: alias !== undefined,
            alias: alias ?? '',
            updatedAt: new Date(version),
            profileData: {
              content,
              updatedAt: new Date(saved),
              organization: {
                name: 'Studio',
                brand: {
                  logo: 'data:image/png;base64,LOGO',
                  website: 'studio.example',
                  email: '',
                  phone: '',
                },
                clientNames: [{ name: 'Acme', shownAs: 'a large bank' }],
              },
            },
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
      .overrideProvider(SharedPrintQueue)
      .useValue({ find, pdf })
      .overrideProvider(PageTickets)
      .useValue(new TicketsInMemory())
      .compile();
    app = moduleRef.createNestApplication<NestExpressApplication>();
    configureApp(app as unknown as NestExpressApplication);
    await app.init();
  });

  beforeEach(() => {
    hidden = [];
    alias = undefined;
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

  /**
   * Each test reads from an address of its own, as the gateway names it, and
   * each request comes from a tab of its own.
   */
  const read = (code: string, token?: string) => {
    const query = /[/?]/.test(code) ? '' : `?ticket=${randomUUID()}`;
    const get = request(app.getHttpServer())
      .get(`/api/shared-resumes/${code}${query}`)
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
    expect(response.headers['x-robots-tag']).toBe('noindex, nofollow');
    expect(sentToRenderer()).toEqual({
      templateId: 'classic',
      settings: { language: 'es' },
      data: CONTENT,
    });
  });

  it.each(['jane-doe~backend', 'Jane-Doe~Backend'])(
    'shows a link by its name: %s',
    async (key) => {
      await read(key).expect(200);
    },
  );

  it.each(['jane-doe~other', 'jane-doe', 'jane-doe~', '~backend', 'a~b~c'])(
    'answers 404 to a name no link has: %s',
    async (key) => {
      await read(key).expect(404);
    },
  );

  it('never tells the code to who has only the name', async () => {
    const card = async (key: string) =>
      ((await read(`${key}/preview`).expect(200)).body as { card: string })
        .card;
    // Asked by the code first, so that the texts are kept
    expect(await card(OPEN)).toContain(OPEN);
    expect(await card('jane-doe~backend')).toContain(
      '/jane-doe~backend/card.jpg',
    );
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

  it.each([
    ['page', OPEN, 200],
    ['preview', `${OPEN}/preview`, 200],
    ['picture', `${OPEN}/card.jpg`, 200],
  ])(
    'gives the readers of an anonymous link nothing that names anybody: %s',
    async (kind, path, status) => {
      alias = 'DEV-14';
      renderer.mockImplementation((_url, init) =>
        // What the renderer is not sent it cannot show
        Promise.resolve(new Response(init?.body as string)),
      );
      const { body, text } = await read(path).expect(status);
      const answer =
        kind === 'picture' ? (body as Buffer).toString() : (text ?? '');
      expect(answer).toContain('DEV-14');
      expect(answer).not.toMatch(/Jane|jane@|600 000|AAAA|Acme|John/);
      if (kind === 'preview') return;
      expect(sentToRenderer()).toMatchObject({
        data: { work: [{ name: 'a large bank' }] },
        brand: {
          name: 'Studio',
          logo: 'data:image/png;base64,LOGO',
          website: 'studio.example',
        },
      });
    },
  );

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
        id: OPEN,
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

  /** Lets the renderer answer only once `finish` is called. */
  const holdRenderer = () => {
    let finish = () => {};
    const finished = new Promise<void>((resolve) => (finish = resolve));
    const load = { now: 0, most: 0 };
    renderer.mockImplementation(async () => {
      load.most = Math.max(load.most, ++load.now);
      await finished;
      load.now -= 1;
      return new Response('<html>Jane</html>');
    });
    return { finish, load };
  };

  const until = async (done: () => boolean) => {
    while (!done()) await new Promise((resolve) => setTimeout(resolve, 5));
  };

  const codesOf = (count: number) =>
    Array.from({ length: count }, (_, index) =>
      `open-${index}`.padEnd(22, '-'),
    );

  it('makes one page for readers who come together, few at once, and turns nobody away', async () => {
    const { finish, load } = holdRenderer();
    const codes = codesOf(PAGES_AT_ONCE * 6);
    // `then` sends the request
    const readers = [...codes, ...codes].map((code) =>
      read(code).then(({ status }) => status),
    );
    await until(() => load.now === PAGES_AT_ONCE);

    finish();
    expect(await Promise.all(readers)).toEqual(readers.map(() => 200));
    expect(renderer).toHaveBeenCalledTimes(codes.length);
    expect(load.most).toBe(PAGES_AT_ONCE);
  });

  it('tells a reader with a ticket how long it takes, then shows the page', async () => {
    const { finish, load } = holdRenderer();
    const first = codesOf(PAGES_AT_ONCE).map((code) =>
      read(code).then(({ status }) => status),
    );
    await until(() => load.now === PAGES_AT_ONCE);
    const ask = () => read(`${OPEN}?ticket=${randomUUID()}`);

    const response = await ask().expect(200);
    expect(response.body).toEqual({ waitSeconds: expect.any(Number) });
    expect(renderer).toHaveBeenCalledTimes(PAGES_AT_ONCE);

    finish();
    await Promise.all(first);
    expect((await ask().expect(200)).body).toEqual({
      html: '<html>Jane</html>',
    });
  }, 10_000);

  it('closes a link also to a reader who waits for its page', async () => {
    const { finish, load } = holdRenderer();
    const first = codesOf(PAGES_AT_ONCE).map((code) =>
      read(code).then(({ status }) => status),
    );
    await until(() => load.now === PAGES_AT_ONCE);
    findUnique.mockClear();
    const waiting = read(OPEN).then(({ status }) => status);
    await until(() => findUnique.mock.calls.length > 0);

    closed = true;
    finish();
    expect(await waiting).toBe(404);
    await Promise.all(first);
    expect(renderer).toHaveBeenCalledTimes(PAGES_AT_ONCE);
  });

  describe('the preview of a link', () => {
    const preview = (code: string, token?: string) =>
      read(`${code}/preview`, token);
    const card = (code: string, token?: string) =>
      read(`${code}/card.jpg`, token);

    beforeEach(() => {
      renderer.mockImplementation(() =>
        Promise.resolve(new Response('picture')),
      );
    });

    afterEach(() => {
      content = CONTENT;
    });

    it('says in short who the resume is about, without contacts', async () => {
      content = {
        ...CONTENT,
        basics: {
          ...CONTENT.basics,
          label: 'Engineer',
          summary: `Builds\n things. ${'word '.repeat(100)}`,
        },
      };
      const response = await preview(OPEN).expect(200);
      expect(response.headers).toMatchObject({
        'cache-control': 'private, no-store',
        'x-robots-tag': 'noindex, nofollow',
      });
      const body = response.body as Record<string, string>;
      expect(Object.keys(body).sort()).toEqual([
        'about',
        'card',
        'label',
        'name',
      ]);
      expect(body).toMatchObject({ name: 'Jane', label: 'Engineer' });
      expect(body.about).toMatch(/^Builds things\. word .* word…$/);
      expect(body.about.length).toBeLessThanOrEqual(200);
      expect(renderer).not.toHaveBeenCalled();
    });

    it.each([
      [
        'skills when there is no summary',
        {
          skills: [
            { name: 'Go' },
            { name: ' ' },
            { name: 'Data', keywords: ['SQL', 'dbt'] },
          ],
        },
        'Go, SQL, dbt',
      ],
      ['nothing when there is nothing to say', { basics: null }, ''],
    ])('names %s', async (_what, resume, about) => {
      content = resume;
      const { body } = await preview(OPEN).expect(200);
      expect(body).toMatchObject({ about });
    });

    it('gives a picture without what the owner hides, made once for all', async () => {
      hidden = ['photo'];
      const [response] = await Promise.all([card(OPEN), card(OPEN)]);
      await card(OPEN).expect(200);

      expect(response.status).toBe(200);
      expect(response.headers).toMatchObject({
        'content-type': 'image/jpeg',
        'cache-control': 'private, no-store',
        'x-robots-tag': 'noindex, nofollow',
      });
      expect((response.body as Buffer).toString()).toBe('picture');
      expect(renderer).toHaveBeenCalledTimes(1);
      expect(sentToRenderer().data.basics).not.toHaveProperty('image');
    });

    it('has a new address and text once the resume changes', async () => {
      const { body: before } = await preview(OPEN).expect(200);
      // Later than the version of the link
      saved = version + 1000;
      content = { basics: { name: 'Jane Doe' } };
      const { body: after } = await preview(OPEN).expect(200);
      saved = 0;

      expect(after).toMatchObject({ name: 'Jane Doe' });
      expect((after as { card: string }).card).not.toBe(
        (before as { card: string }).card,
      );
    });

    it.each([
      ['for signed-in users', MEMBERS, 401],
      ['that is not there', 'closed-link-1234567890', 404],
    ])('tells nobody of a resume %s', async (_what, code, status) => {
      await preview(code, tokenFor(300)).expect(status);
      await card(code, tokenFor(300)).expect(status);
      expect(renderer).not.toHaveBeenCalled();
    });

    it('is gone at once with its link, also while the picture is drawn', async () => {
      await preview(OPEN).expect(200);
      renderer.mockImplementation(() => {
        closed = true;
        return Promise.resolve(new Response('picture'));
      });
      await card(OPEN).expect(404);
      await preview(OPEN).expect(404);
    });

    it('tries again after a picture that could not be made', async () => {
      renderer.mockResolvedValueOnce(Response.json({}, { status: 500 }));
      await card(OPEN).expect(503);
      await card(OPEN).expect(200);
    });
  });

  it('gives a printed PDF to readers and lets nobody keep it', async () => {
    find.mockResolvedValue('DONE');
    pdf.mockResolvedValue({
      pdf: Buffer.from('%PDF-1.7'),
      disposition: 'attachment; filename="Jane.pdf"',
    });
    const path = `/api/shared-resumes/${OPEN}/pdf`;
    const prepared = await request(app.getHttpServer()).post(path).expect(200);
    expect(prepared.body).toEqual({ ready: true });

    const response = await read(`${OPEN}/pdf`).expect(200);
    expect(response.headers).toMatchObject({
      'content-type': 'application/pdf',
      'content-disposition': 'attachment; filename="Jane.pdf"',
      'cache-control': 'private, no-store',
      'x-robots-tag': 'noindex, nofollow',
    });
    await read(`${MEMBERS}/pdf`).expect(401);
    await request(app.getHttpServer())
      .post(`/api/shared-resumes/${MEMBERS}/pdf`)
      .expect(401);
  });

  it.each(['', '?ticket=1'])(
    'refuses a request without a random ticket (%s)',
    async (query) => {
      await request(app.getHttpServer())
        .get(`/api/shared-resumes/${OPEN}${query}`)
        .expect(400);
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

  describe('the body of a link', () => {
    const valid = { profileDataId: 'pd-1', templateId: 'classic' };

    it.each([
      ['an unknown setting', { settings: { margin: 10 } }],
      ['a wrong colour', { settings: { accentColor: 'red' } }],
      ['a list for the settings', { settings: [] }],
      ['a template that is a path', { templateId: '../classic' }],
      ['an unknown access', { access: 'NOBODY' }],
      ['an unknown hidden part', { hidden: ['name'] }],
    ])('is refused with %s', async (_name, part) => {
      const cookie = `access_token=${tokenFor(60)}`;
      await request(app.getHttpServer())
        .post('/api/resume-links')
        .set('Cookie', cookie)
        .send({ ...valid, ...part })
        .expect(400);
      await request(app.getHttpServer())
        .patch('/api/resume-links/link-1')
        .set('Cookie', cookie)
        .send(part)
        .expect(400);
    });
  });
});
