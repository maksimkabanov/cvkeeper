import { generateKeyPairSync } from 'node:crypto';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { sign } from 'jsonwebtoken';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/configure-app';
import { COMPANY_PLANS } from '../src/entitlements/plans';
import {
  OFFER_PEOPLE_MAX,
  type OfferDto,
  type OfferPageDto,
} from '../src/offers/offers.dto';
import { OFFER_RESUMES_MAX_BYTES } from '../src/offers/offers.service';
import { PrismaService } from '../src/prisma.service';
import { RendererClient } from '../src/prints/renderer-client';
import { UsersService } from '../src/users/users.service';
import { deleteUserData } from './delete-user-data';

const OFFERS = '/api/company/offers';
const PROFILES = '/api/profile-data';
const NEW_OFFER = { title: 'Payment service', templateId: 'classic' };
const CONTENT = { basics: { name: 'Jane Doe', label: 'Backend developer' } };
const DAY_MS = 24 * 60 * 60 * 1000;

type Method = 'get' | 'post' | 'patch' | 'delete';

/** Offers as managers of a company make them, against a real Postgres. */
describe('offers of a company (e2e)', () => {
  const keys = generateKeyPairSync('rsa', {
    modulusLength: 2048,
    publicKeyEncoding: { type: 'spki', format: 'pem' },
    privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
  });
  const run = `e2e-offers-${process.pid}-${Date.now()}`;
  let people = 0;
  let app: NestExpressApplication;
  let users: UsersService;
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
    return {
      userId,
      send,
      offers: async () =>
        (await send('get', OFFERS).expect(200)).body as OfferPageDto,
      addProfile: async (content: object = CONTENT) => {
        const { body } = await send('post', PROFILES, {
          title: 'CV',
          content,
        }).expect(201);
        return body as { id: string; updatedAt: string };
      },
      newOffer: async (more: object = {}) =>
        (await send('post', OFFERS, { ...NEW_OFFER, ...more }).expect(201))
          .body as OfferDto,
      /** An offer after a change that is taken. */
      change: async (method: Method, path: string, body?: object) =>
        (await send(method, `${OFFERS}/${path}`, body).expect(200))
          .body as OfferDto,
    };
  };

  const newOwner = async () => {
    const owner = await newPerson();
    const { body } = await owner
      .send('post', '/api/company', { name: 'Studio', accepted: true })
      .expect(201);
    return { ...owner, organizationId: (body as { id: string }).id };
  };

  type Owner = Awaited<ReturnType<typeof newOwner>>;

  /** An offer of one person. */
  const newFilled = async (owner: Owner, content?: object) => {
    const profile = await owner.addProfile(content);
    const { id } = await owner.newOffer();
    const offer = await owner.change('post', `${id}/people`, {
      profileDataIds: [profile.id],
    });
    return { offer, id, profile, personId: offer.people[0].id };
  };

  const versionOf = async (id: string) =>
    (await prisma.offerPerson.findUniqueOrThrow({ where: { id } })).version;

  beforeAll(async () => {
    process.env.JWT_PUBLIC_KEY = keys.publicKey;
    process.env.COMPANIES_ENABLED = 'true';
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(RendererClient)
      .useValue({ sharedPage: () => Promise.resolve('<html>') })
      .compile();
    app = configureApp(
      moduleRef.createNestApplication<NestExpressApplication>(),
    );
    await app.init();
    users = app.get(UsersService);
    prisma = app.get(PrismaService);
  });

  afterAll(async () => {
    delete process.env.COMPANIES_ENABLED;
    const createdById = { startsWith: run };
    await prisma.profileData.deleteMany({ where: { createdById } });
    await prisma.organization.deleteMany({
      where: { users: { some: { id: createdById } } },
    });
    await prisma.user.deleteMany({ where: { id: createdById } });
    await app.close();
  });

  it('belongs to all managers of the company and to nobody else', async () => {
    const owner = await newOwner();
    const manager = await newPerson(owner.organizationId, true);
    const employee = await newPerson(owner.organizationId);
    const individual = await newPerson();
    const other = await newOwner();
    const { id, personId, profile } = await newFilled(owner);
    const path = `${OFFERS}/${id}`;

    expect((await manager.offers()).items).toMatchObject([
      { id, title: 'Payment service', status: 'DRAFT', peopleCount: 1 },
    ]);
    await manager.change('patch', id, { title: 'Payments' });

    const ways: [Method, string, object?][] = [
      ['get', path],
      ['patch', path, { title: 'Mine' }],
      ['post', `${path}/people`, { profileDataIds: [profile.id] }],
      ['patch', `${path}/people/${personId}`, { role: 'Mine' }],
      ['delete', `${path}/people/${personId}`],
      ['delete', path],
    ];
    for (const way of ways) {
      await other.send(...way).expect(404);
      await employee.send(...way).expect(403);
      await individual.send(...way).expect(403);
    }
    expect((await other.offers()).items).toEqual([]);
    await employee.send('post', OFFERS, NEW_OFFER).expect(403);
    await individual.send('get', OFFERS).expect(403);

    await manager.send('delete', path).expect(204);
    expect((await owner.offers()).items).toEqual([]);
  });

  it('is found by the words of its title and client', async () => {
    const owner = await newOwner();
    await owner.newOffer({ title: 'Payments', clientName: 'Acme Bank' });
    await owner.newOffer({ title: 'Payments', clientName: 'Other' });
    const other = await newOwner();
    await other.newOffer({ title: 'Payments', clientName: 'Acme' });
    const found = async (q: string) => {
      const { body } = await owner
        .send('get', `${OFFERS}?q=${encodeURIComponent(q)}`)
        .expect(200);
      return (body as OfferPageDto).items.map(({ clientName }) => clientName);
    };
    expect(await found('acme pay')).toEqual(['Acme Bank']);
    expect(await found('nobody')).toEqual([]);
    expect(await found(' ')).toHaveLength(2);
    await owner.send('get', `${OFFERS}?q=${'x'.repeat(201)}`).expect(400);
  });

  it('does not exist while companies are off', async () => {
    const { send } = await newOwner();
    process.env.COMPANIES_ENABLED = 'false';
    try {
      await send('get', OFFERS).expect(404);
      await send('post', OFFERS, NEW_OFFER).expect(404);
    } finally {
      process.env.COMPANIES_ENABLED = 'true';
    }
  });

  it('offers only profiles of the company', async () => {
    const owner = await newOwner();
    const stranger = await newOwner();
    const { id } = await owner.newOffer();
    const own = await owner.addProfile();
    const foreign = await stranger.addProfile();
    await owner
      .send('post', `${OFFERS}/${id}/people`, {
        profileDataIds: [own.id, foreign.id],
      })
      .expect(400);
    const { body } = await owner.send('get', `${OFFERS}/${id}`).expect(200);
    expect((body as OfferDto).people).toEqual([]);
  });

  it('keeps a resume as it was until it is renewed', async () => {
    const owner = await newOwner();
    const { id, offer, personId, profile } = await newFilled(owner);
    expect(offer.people).toMatchObject([
      {
        name: 'Jane Doe',
        role: 'Backend developer',
        anonymous: true,
        profileChanged: false,
      },
    ]);
    const change = { content: { basics: { name: 'Jane Roe' } } };
    await owner
      .send('patch', `${PROFILES}/${profile.id}`, {
        ...change,
        updatedAt: profile.updatedAt,
      })
      .expect(200);

    const [before] = (await owner.change('get', id)).people;
    expect(before).toMatchObject({ name: 'Jane Doe', profileChanged: true });
    // Adding the same profile again changes nothing
    const again = { profileDataIds: [profile.id] };
    expect(
      (await owner.change('post', `${id}/people`, again)).people,
    ).toMatchObject([{ name: 'Jane Doe' }]);

    const path = `${id}/people/${personId}`;
    const renewed = await owner.change('patch', path, { renewResume: true });
    expect(renewed.people).toMatchObject([
      { name: 'Jane Roe', profileChanged: false },
    ]);
  });

  it('makes a new version exactly when a resume looks different', async () => {
    const owner = await newOwner();
    const { id, personId } = await newFilled(owner);
    const path = `${id}/people/${personId}`;
    const changes: [boolean, () => Promise<unknown>][] = [
      [false, () => owner.change('patch', id, { intro: 'Hello' })],
      [false, () => owner.change('patch', path, { summary: 'Fits' })],
      [true, () => owner.change('patch', id, { templateId: 'simple' })],
      [true, () => owner.change('patch', id, { settings: {} })],
      [true, () => owner.change('patch', path, { alias: 'DEV-1' })],
      // The form sends all its fields, also those nobody has changed
      [
        false,
        () =>
          owner.change('patch', path, {
            rate: '50',
            anonymous: true,
            alias: 'DEV-1',
          }),
      ],
      [true, () => owner.change('patch', path, { renewResume: true })],
      [
        true,
        () => owner.send('patch', '/api/company', { name: 'New' }).expect(204),
      ],
      [true, () => owner.change('patch', path, { anonymous: false })],
      // Nobody sees the alias of a person who is named
      [false, () => owner.change('patch', path, { alias: 'DEV-2' })],
      // Without the name of the company
      [
        false,
        () => owner.send('patch', '/api/company', { name: 'Old' }).expect(204),
      ],
    ];
    for (const [index, [renews, change]] of changes.entries()) {
      const before = await versionOf(personId);
      await change();
      expect([index, (await versionOf(personId)) > before]).toEqual([
        index,
        renews,
      ]);
    }
  });

  it('takes a role from a resume without a broken character', async () => {
    const owner = await newOwner();
    const label = `${'x'.repeat(199)}😀`;
    const { offer } = await newFilled(owner, { basics: { label } });
    expect(offer.people[0].role).toBe('x'.repeat(199));
  });

  it('keeps what is said of people, and their order', async () => {
    const owner = await newOwner();
    const { id } = await owner.newOffer();
    const profiles = await Promise.all([
      owner.addProfile(),
      owner.addProfile(),
    ]);
    const { people: added } = await owner.change('post', `${id}/people`, {
      profileDataIds: profiles.map((profile) => profile.id),
    });
    const [first, second] = added.map((person) => person.id);
    const said = {
      role: 'Lead',
      summary: 'Fits well',
      availableFrom: '2027-02-01',
      allocation: 50,
      rate: '45 € / h',
      alias: 'DEV-1',
    };
    await owner.change('patch', `${id}/people/${first}`, said);
    const { people } = await owner.change('patch', id, {
      order: [second, first],
    });
    expect(people.map((person) => person.id)).toEqual([second, first]);
    expect(people[1]).toMatchObject(said);
    const cleared = await owner.change('patch', `${id}/people/${first}`, {
      availableFrom: null,
      allocation: null,
    });
    expect(cleared.people[1]).toMatchObject({
      role: 'Lead',
      availableFrom: null,
      allocation: null,
    });
    await owner
      .send('patch', `${OFFERS}/${id}`, { order: [first] })
      .expect(409);
  });

  it('opens only with people, and for a limited time', async () => {
    const owner = await newOwner();
    const empty = await owner.newOffer();
    await owner
      .send('patch', `${OFFERS}/${empty.id}`, { status: 'OPEN' })
      .expect(409)
      .expect(({ body }) =>
        expect(body).toMatchObject({ code: 'OFFER_EMPTY' }),
      );

    const { id, offer } = await newFilled(owner);
    const daysLeft = (expiresAt: unknown) =>
      Math.round(
        (new Date(expiresAt as string).getTime() - Date.now()) / DAY_MS,
      );
    expect(daysLeft(offer.expiresAt)).toBe(30);
    await prisma.offer.update({
      where: { id },
      data: { status: 'CLOSED', expiresAt: new Date(0) },
    });
    const opened = await owner.change('patch', id, { status: 'OPEN' });
    expect(opened.status).toBe('OPEN');
    const last = `${OFFERS}/${id}/people/${opened.people[0].id}`;
    await owner.send('delete', last).expect(409);
    expect(daysLeft(opened.expiresAt)).toBe(30);
    for (const days of [-1, 400]) {
      const expiresAt = new Date(Date.now() + days * DAY_MS).toISOString();
      await owner.send('patch', `${OFFERS}/${id}`, { expiresAt }).expect(400);
    }
  });

  it.each([
    { title: ' ' },
    { title: null },
    { contactEmail: 'nobody' },
    { expiresAt: 'tomorrow' },
    { status: 'PUBLISHED' },
    { settings: { accentColor: 'red' } },
    { organizationId: 'other' },
  ])('refuses %j', async (change) => {
    const owner = await newOwner();
    const { id } = await owner.newOffer();
    await owner.send('patch', `${OFFERS}/${id}`, change).expect(400);
  });

  it.each([
    { allocation: 101 },
    { availableFrom: '2027-02-30' },
    { availableFrom: '2027-02-01T10:00:00Z' },
    { role: null },
    { renewResume: false },
  ])('refuses %j of a person', async (change) => {
    const owner = await newOwner();
    const { id, personId } = await newFilled(owner);
    await owner
      .send('patch', `${OFFERS}/${id}/people/${personId}`, change)
      .expect(400);
  });

  it('lets who is stopped from sharing only close offers', async () => {
    const owner = await newOwner();
    const { id } = await newFilled(owner);
    await owner.change('patch', id, { status: 'OPEN' });
    await users.setSharingBlocked(owner.userId, true);

    await owner.send('post', OFFERS, NEW_OFFER).expect(403);
    await owner
      .send('patch', `${OFFERS}/${id}`, { status: 'CLOSED', title: 'New' })
      .expect(403);
    expect((await owner.offers()).items).toMatchObject([{ opens: false }]);
    await owner.change('patch', id, { status: 'CLOSED' });
    await owner
      .send('patch', `${OFFERS}/${id}`, { status: 'OPEN' })
      .expect(403);
  });

  it('opens for nobody when an earlier account of the owner was blocked', async () => {
    const owner = await newOwner();
    const { id } = await owner.newOffer();
    const { userId: limitsId } = await newPerson();
    await prisma.organization.update({
      where: { id: owner.organizationId },
      data: { limitsId },
    });
    expect((await owner.change('get', id)).opens).toBe(true);
    await users.setSharingBlocked(limitsId, true);
    expect((await owner.change('get', id)).opens).toBe(false);
  });

  it('has a limit of offers, of people and of room for resumes', async () => {
    const owner = await newOwner();
    const { organizationId, userId: createdById } = owner;
    const { id } = await newFilled(owner);
    const { id: another } = await owner.addProfile();
    const add = () =>
      owner.send('post', `${OFFERS}/${id}/people`, {
        profileDataIds: [another],
      });

    const extra = await prisma.profileData.createManyAndReturn({
      data: Array.from({ length: OFFER_PEOPLE_MAX - 1 }, () => ({
        title: 'CV',
        content: {},
        createdById,
        organizationId,
      })),
    });
    await owner.change('post', `${id}/people`, {
      profileDataIds: extra.map((profile) => profile.id),
    });
    const { body: full } = await add().expect(409);
    expect(full).toMatchObject({ code: 'OFFER_FULL' });

    await prisma.offerPerson.deleteMany({
      where: { offerId: id, profileDataId: { not: extra[0].id } },
    });
    // Does not compress, as random texts of real resumes hardly do
    await prisma.$executeRaw`ALTER TABLE "OfferPerson" ALTER "content" SET STORAGE EXTERNAL`;
    try {
      await prisma.$executeRaw`
        UPDATE "OfferPerson"
        SET "content" = jsonb_build_object('text', repeat('x', ${OFFER_RESUMES_MAX_BYTES}::int))
        WHERE "offerId" = ${id}`;
      const { body: large } = await add().expect(409);
      expect(large).toMatchObject({ code: 'OFFERS_TOO_LARGE' });
    } finally {
      await prisma.$executeRaw`ALTER TABLE "OfferPerson" ALTER "content" SET STORAGE EXTENDED`;
    }

    const limit = COMPANY_PLANS.FREE.offers;
    await prisma.offer.createMany({
      data: Array.from({ length: limit - 1 }, (_, index) => ({
        ...NEW_OFFER,
        code: `${run}-${index}`,
        expiresAt: new Date(),
        organizationId,
        createdById,
      })),
    });
    const { body } = await owner.send('post', OFFERS, NEW_OFFER).expect(403);
    expect(body).toMatchObject({
      code: 'LIMIT_REACHED',
      metric: 'offers',
      limit,
    });
  });

  it('goes with what it is about', async () => {
    const owner = await newOwner();
    const manager = await newPerson(owner.organizationId, true);
    const { id, profile } = await newFilled(owner);
    const made = await manager.newOffer();
    // An offer stays with the company when its maker leaves
    await deleteUserData(app, manager.userId);
    expect((await owner.offers()).items.map((offer) => offer.id)).toContain(
      made.id,
    );
    await owner.send('delete', `${PROFILES}/${profile.id}`).expect(200);
    expect((await owner.change('get', id)).people).toEqual([]);

    await newFilled(owner);
    await deleteUserData(app, owner.userId);
    const { organizationId } = owner;
    expect(await prisma.offer.count({ where: { organizationId } })).toBe(0);
  });
});
