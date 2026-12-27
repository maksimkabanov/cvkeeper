import { generateKeyPairSync, randomUUID } from 'node:crypto';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { unzipSync } from 'fflate';
import { sign } from 'jsonwebtoken';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/configure-app';
import {
  COMPANY_FILES_MAX_BYTES,
  makeRoom,
  OWNER_FILES_MAX_BYTES,
} from '../src/jobs/job-files';
import type { OfferDto } from '../src/offers/offers.dto';
import { ARCHIVES_PER_MINUTE } from '../src/offers/shared-offers.controller';
import type { SharedOfferDto } from '../src/offers/shared-offers.dto';
import { PrismaService } from '../src/prisma.service';
import {
  RendererClient,
  type RenderRequest,
} from '../src/prints/renderer-client';
import { SharedPrintQueue } from '../src/resume-links/shared-print-queue';
import { SharedPrintWorker } from '../src/resume-links/shared-print-worker';
import { UsersService } from '../src/users/users.service';
import { deleteUserData } from './delete-user-data';

const OFFERS = '/api/company/offers';
const SHARED = '/api/shared-offers';
const CONTENT = {
  basics: {
    name: 'Jane Doe',
    label: 'Backend developer',
    email: 'jane@doe.example',
  },
  work: [{ name: 'First Bank', summary: 'Payments of First Bank' }],
};
/** What readers of an anonymous person must never get. */
const SECRET = /Jane|doe|First Bank|Secret client|Acme CV/i;

type Method = 'get' | 'post' | 'patch' | 'delete' | 'put';

/** Offers as clients get them, against a real Postgres. Deletes every job in it. */
describe('offers for clients (e2e)', () => {
  const keys = generateKeyPairSync('rsa', {
    modulusLength: 2048,
    publicKeyEncoding: { type: 'spki', format: 'pem' },
    privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
  });
  const run = `e2e-shared-offers-${process.pid}-${Date.now()}`;
  const renderer = {
    sharedPage: jest.fn((asked: RenderRequest) =>
      Promise.resolve(JSON.stringify(asked)),
    ),
    print: jest.fn((asked: Uint8Array) => {
      const { data } = JSON.parse(Buffer.from(asked).toString()) as {
        data: { basics: { name: string } };
      };
      return Promise.resolve({
        pdf: Buffer.from(asked),
        disposition: `attachment; filename="x"; filename*=UTF-8''${encodeURIComponent(data.basics.name)}.pdf`,
      });
    }),
  };
  let people = 0;
  /** A reader for the limits by address. */
  let address = 0;
  let app: NestExpressApplication;
  let prisma: PrismaService;

  const newPerson = async (organizationId?: string, manages = false) => {
    const userId = `${run}-${++people}`;
    await prisma.user.create({ data: { id: userId, organizationId } });
    if (organizationId && manages) {
      await prisma.organizationManager.create({
        data: { userId, organizationId, role: 'MANAGER' },
      });
    }
    const token = sign({ sub: userId, email: 'a@b.co' }, keys.privateKey, {
      algorithm: 'RS256',
      expiresIn: '5m',
    });
    const send = (method: Method, path: string, body?: object) =>
      request(app.getHttpServer())
        [method](path)
        .set('Authorization', `Bearer ${token}`)
        .send(body);
    return { userId, send };
  };

  /** A company with an offer of so many people that anybody may open. */
  const newOffer = async (count = 1, more: object = {}) => {
    const owner = await newPerson();
    const { body } = await owner
      .send('post', '/api/company', { name: 'Studio', accepted: true })
      .expect(201);
    const change = async (method: Method, path: string, data?: object) =>
      (await owner.send(method, `${OFFERS}${path}`, data)).body as OfferDto;
    const { id, code } = await change('post', '', {
      title: 'Payment service',
      templateId: 'classic',
      clientName: 'Secret client',
      ...more,
    });
    const organizationId = (body as { id: string }).id;
    const profiles = await prisma.profileData.createManyAndReturn({
      data: Array.from({ length: count }, () => ({
        title: 'Acme CV',
        content: CONTENT,
        createdById: owner.userId,
        organizationId,
      })),
    });
    const added = await change('post', `/${id}/people`, {
      profileDataIds: profiles.map((profile) => profile.id),
    });
    await change('patch', `/${id}`, { status: 'OPEN' });
    return {
      owner,
      organizationId,
      id,
      code,
      ids: added.people.map((person) => person.id),
      profileIds: profiles.map((profile) => profile.id),
      change: (data: object) => change('patch', `/${id}`, data),
      changePerson: (personId: string, data: object) =>
        change('patch', `/${id}/people/${personId}`, data),
    };
  };

  const read = (path: string, method: 'get' | 'post' = 'get') =>
    request(app.getHttpServer())[method](`${SHARED}/${path}`);
  const pageOf = async (code: string, personId: string) => {
    const { body } = await read(`${code}/people/${personId}`)
      .query({ ticket: randomUUID() })
      .expect(200);
    return JSON.parse((body as { html: string }).html) as RenderRequest;
  };
  const jobsOf = (offerId: string) =>
    prisma.job.count({ where: { offerPerson: { offerId } } });
  const download = (path: string) =>
    read(path)
      .buffer()
      .parse((response, done) => {
        const chunks: Buffer[] = [];
        response.on('data', (chunk: Buffer) => chunks.push(chunk));
        response.on('end', () => done(null, Buffer.concat(chunks)));
      });

  beforeAll(async () => {
    process.env.JWT_PUBLIC_KEY = keys.publicKey;
    process.env.COMPANIES_ENABLED = 'true';
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(RendererClient)
      .useValue(renderer)
      .compile();
    app = configureApp(
      moduleRef.createNestApplication<NestExpressApplication>(),
    );
    await app.init();
    prisma = app.get(PrismaService);
    await prisma.job.deleteMany();
    app.get(SharedPrintWorker).start();
  });

  beforeEach(() => renderer.print.mockClear());

  afterAll(async () => {
    delete process.env.COMPANIES_ENABLED;
    const createdById = { startsWith: run };
    await prisma.job.deleteMany({ where: { createdById } });
    await prisma.profileData.deleteMany({ where: { createdById } });
    await prisma.organization.deleteMany({
      where: { users: { some: { id: createdById } } },
    });
    await prisma.user.deleteMany({ where: { id: createdById } });
    await app.close();
  });

  it('shows a client the offer without what is only for the company', async () => {
    const { code, change, changePerson, ids } = await newOffer(2, {
      intro: 'Two people',
      contactName: 'Ann',
      contactEmail: 'ann@studio.example',
    });
    await changePerson(ids[0], {
      role: 'Jane as a lead at First Bank',
      summary: 'Write to jane@doe.example',
      availableFrom: '2027-02-01',
      allocation: 50,
      rate: '45 € / h',
    });
    await changePerson(ids[1], { anonymous: false, rate: '40 € / h' });

    const response = await read(code).expect(200);
    expect(response.headers['cache-control']).toBe('private, no-store');
    expect(response.headers['x-robots-tag']).toContain('noindex');
    const offer = response.body as SharedOfferDto;
    expect(offer).toMatchObject({
      draft: false,
      title: 'Payment service',
      intro: 'Two people',
      contactName: 'Ann',
      company: { name: 'Studio' },
    });
    const [anonymous, named] = offer.people;
    expect(anonymous).toMatchObject({
      name: 'J. D.',
      availableFrom: '2027-02-01',
      allocation: 50,
    });
    expect(JSON.stringify(anonymous)).not.toMatch(SECRET);
    expect(named).toMatchObject({
      name: 'Jane Doe',
      role: 'Backend developer',
    });
    expect(JSON.stringify(offer)).not.toMatch(/Secret client|Acme CV|€/);

    await change({ showRates: true });
    const { body } = await read(code).expect(200);
    expect((body as SharedOfferDto).people[0].rate).toBe('45 € / h');
  });

  it('shows and prints an anonymous resume of the version in the offer', async () => {
    const { code, ids, owner, profileIds, changePerson } = await newOffer();
    const path = `${code}/people/${ids[0]}`;
    const first = await pageOf(code, ids[0]);
    expect(first).toMatchObject({
      templateId: 'classic',
      data: { basics: { name: 'J. D.' } },
      brand: { name: 'Studio' },
    });
    expect(JSON.stringify(first)).not.toMatch(SECRET);
    await read(`${path}/pdf`).expect(404);
    await read(`${path}/pdf`, 'post').expect(200, { ready: true });
    const { body: pdf, headers } = await download(`${path}/pdf`).expect(200);
    expect(JSON.parse(String(pdf))).toEqual(first);
    expect(headers['content-disposition']).not.toMatch(SECRET);

    await prisma.profileData.update({
      where: { id: profileIds[0] },
      data: { content: { basics: { name: 'Mary Major' } } },
    });
    expect(await pageOf(code, ids[0])).toEqual(first);
    await changePerson(ids[0], { renewResume: true });
    expect(await pageOf(code, ids[0])).toMatchObject({
      data: { basics: { name: 'M. M.' } },
    });
    await read(`${path}/pdf`).expect(404);

    // Names of clients are cut at once, also in offers sent before
    await changePerson(ids[0], { anonymous: true });
    await owner
      .send('put', '/api/company/brand', {
        website: 'studio.example',
        email: '',
        phone: '',
        onNamedResumes: false,
      })
      .expect(204);
    expect((await pageOf(code, ids[0])).brand).toEqual({
      name: 'Studio',
      website: 'studio.example',
    });
  });

  it('gives all resumes in one archive and prints each once', async () => {
    const { code, ids, changePerson, id } = await newOffer(3);
    await changePerson(ids[2], { alias: 'DEV/3' });
    await read(`${code}/people/${ids[0]}/pdf`, 'post').expect(200);
    await read(`${code}/archive`).expect(404);

    const asked = await Promise.all(
      [1, 2, 3].map(() => read(`${code}/archive`, 'post')),
    );
    expect(asked.map(({ body }) => body as unknown)).toEqual(
      asked.map(() => ({ ready: true })),
    );
    expect(renderer.print).toHaveBeenCalledTimes(3);
    expect(await jobsOf(id)).toBe(3);

    const { body, headers } = await download(`${code}/archive`).expect(200);
    expect(headers).toMatchObject({
      'content-type': 'application/zip',
      'cache-control': 'private, no-store',
    });
    expect(headers['content-disposition']).toContain('Payment service.zip');
    const files = unzipSync(body as Buffer);
    expect(Object.keys(files)).toEqual([
      '1. J. D..pdf',
      '2. J. D..pdf',
      '3. DEV 3.pdf',
    ]);
    for (const file of Object.values(files)) {
      expect(Buffer.from(file).toString()).not.toMatch(SECRET);
    }
    // One change prints one resume again
    await changePerson(ids[1], { alias: 'DEV-2' });
    await read(`${code}/archive`).expect(404);
    await read(`${code}/archive`, 'post').expect(200, { ready: true });
    expect(renderer.print).toHaveBeenCalledTimes(4);
  });

  it('is gone at once when closed, over, blocked, empty or deleted', async () => {
    const ends: Record<
      string,
      (offer: Awaited<ReturnType<typeof newOffer>>) => Promise<unknown>
    > = {
      closed: ({ change }) => change({ status: 'CLOSED' }),
      over: ({ id }) =>
        prisma.offer.update({
          where: { id },
          data: { expiresAt: new Date(Date.now() - 1000) },
        }),
      blocked: ({ owner }) =>
        app.get(UsersService).setSharingBlocked(owner.userId, true),
      empty: ({ owner, profileIds }) =>
        owner.send('delete', `/api/profile-data/${profileIds[0]}`),
      deleted: ({ owner, id }) => owner.send('delete', `${OFFERS}/${id}`),
    };
    for (const [name, end] of Object.entries(ends)) {
      const offer = await newOffer();
      const { code, id, ids } = offer;
      const person = `${code}/people/${ids[0]}`;
      await read(`${code}/archive`, 'post').expect(200, { ready: true });
      await pageOf(code, ids[0]);
      await end(offer);
      const answers = await Promise.all([
        read(code),
        read(person).query({ ticket: randomUUID() }),
        read(`${person}/pdf`),
        read(`${person}/pdf`, 'post'),
        read(`${code}/archive`),
        read(`${code}/archive`, 'post'),
      ]);
      expect([name, ...answers.map(({ status }) => status)]).toEqual([
        name,
        ...answers.map(() => 404),
      ]);
      await app.get(SharedPrintQueue).cleanUp();
      // A block may be lifted; what it hides goes after its 7 days
      expect([name, await jobsOf(id)]).toEqual([
        name,
        name === 'blocked' ? 1 : 0,
      ]);
    }
  });

  it('tells the wait of the resume that is made last', async () => {
    const { code, ids } = await newOffer(6);
    // Prints here take no time, and a wait is told in whole seconds
    app.get(SharedPrintQueue).tookMs(60_000);
    let release = () => {};
    const blocked = new Promise<void>((resolve) => (release = resolve));
    const print = renderer.print.getMockImplementation()!;
    renderer.print.mockImplementation(async (asked) => {
      await blocked;
      return print(asked);
    });
    try {
      const last = `${code}/people/${ids[5]}/pdf`;
      const first = (await read(last, 'post')).body as { waitSeconds: number };
      const { body } = await read(`${code}/archive`, 'post').expect(200);
      expect((body as { waitSeconds: number }).waitSeconds).toBeGreaterThan(
        first.waitSeconds,
      );
    } finally {
      release();
      renderer.print.mockImplementation(print);
    }
    await read(`${code}/archive`, 'post').expect(200, { ready: true });
  }, 20_000);

  it('lets a manager change an offer while clients ask for its PDFs', async () => {
    const { organizationId, id, code, ids } = await newOffer(8);
    const manager = await newPerson(organizationId, true);
    for (const personId of ids.slice(1)) {
      const path = `${code}/people/${personId}/pdf`;
      const [removed, ...asked] = await Promise.all([
        manager.send('delete', `${OFFERS}/${id}/people/${personId}`),
        read(path, 'post'),
        read(path, 'post'),
      ]);
      expect(removed.status).toBe(200);
      for (const { status } of asked) expect([200, 404]).toContain(status);
    }
  }, 20_000);

  it('deletes what was printed of an earlier version', async () => {
    const { code, id, ids, changePerson } = await newOffer(2);
    await read(`${code}/archive`, 'post').expect(200, { ready: true });
    await app.get(SharedPrintQueue).cleanUp();
    expect(await jobsOf(id)).toBe(2);
    await changePerson(ids[0], { alias: 'DEV-1' });
    await app.get(SharedPrintQueue).cleanUp();
    expect(await jobsOf(id)).toBe(1);
  });

  it('shows a draft only to managers of the company', async () => {
    const { code, change, organizationId, owner, ids } = await newOffer();
    await change({ status: 'DRAFT' });
    const manager = await newPerson(organizationId, true);
    const employee = await newPerson(organizationId);
    const stranger = (await newOffer()).owner;
    for (const { send } of [owner, manager]) {
      const { body } = await send('get', `${SHARED}/${code}`).expect(200);
      expect(body).toMatchObject({ draft: true });
    }
    for (const { send } of [employee, stranger]) {
      await send('get', `${SHARED}/${code}`).expect(404);
    }
    await read(code).expect(404);
    await read(`${code}/people/${ids[0]}/pdf`, 'post').expect(404);
  });

  it('asks to sign in where the company wants it, and is off with companies', async () => {
    const { code, ids } = await newOffer(1, { access: 'SIGNED_IN' });
    const reader = await newPerson();
    await read(code).expect(401);
    await read(`${code}/archive`, 'post').expect(401);
    await reader.send('get', `${SHARED}/${code}`).expect(200);
    const other = await newOffer();
    await read(`${other.code}/people/${ids[0]}/pdf`, 'post').expect(404);
    await read('unknown').expect(404);
    process.env.COMPANIES_ENABLED = 'false';
    try {
      await read(other.code).expect(404);
    } finally {
      process.env.COMPANIES_ENABLED = 'true';
    }
  });

  it('goes on when the manager who made it leaves', async () => {
    const { organizationId, id, code, ids } = await newOffer();
    const manager = await newPerson(organizationId, true);
    await prisma.offer.update({
      where: { id },
      data: { createdById: manager.userId },
    });
    await deleteUserData(app, manager.userId);
    await read(`${code}/people/${ids[0]}/pdf`, 'post').expect(200, {
      ready: true,
    });
  });

  it('limits how many archives one address downloads', async () => {
    const from = `10.1.0.${++address}`;
    const statuses: number[] = [];
    for (let count = 0; count <= ARCHIVES_PER_MINUTE; count += 1) {
      const { status } = await read('unknown/archive').set(
        'X-Forwarded-For',
        from,
      );
      statuses.push(status);
    }
    expect(statuses.pop()).toBe(429);
    expect(new Set(statuses)).toEqual(new Set([404]));
  });

  it('gives a company more room for files than a person', async () => {
    const { owner } = await newOffer();
    const { userId: person } = await newPerson();
    const old = new Date(Date.now() - 60 * 60 * 1000);
    const left = async (createdById: string) => {
      await prisma.job.create({
        data: {
          type: 'SHARED_PRINT',
          status: 'DONE',
          fileName: '',
          pdf: Buffer.from('pdf'),
          createdById,
          usePeriodStart: old,
          finishedAt: old,
        },
      });
      await makeRoom(prisma, createdById, OWNER_FILES_MAX_BYTES + 1);
      const kept = await prisma.job.count({ where: { createdById } });
      await makeRoom(prisma, createdById, COMPANY_FILES_MAX_BYTES + 1);
      return [kept, await prisma.job.count({ where: { createdById } })];
    };
    expect(await left(person)).toEqual([0, 0]);
    expect(await left(owner.userId)).toEqual([1, 0]);
  });
});
