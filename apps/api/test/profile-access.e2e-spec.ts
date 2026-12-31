import { generateKeyPairSync } from 'node:crypto';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { sign } from 'jsonwebtoken';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/configure-app';
import type { ProfileData } from '../src/generated/client';
import { PrismaService } from '../src/prisma.service';
import { RendererClient } from '../src/prints/renderer-client';
import { ResumeTailor } from '../src/tailoring/resume-tailor';

const PHOTO = 'data:image/png;base64,iVBORw0KGgo=';
const PROFILES = '/api/profile-data';

type Method = 'get' | 'post' | 'patch' | 'delete';
type Way = {
  way: string;
  method: Method;
  path: (profile: ProfileData) => string;
  body?: (profile: ProfileData) => object;
  /** The answers to the owner and to anybody else. */
  owner: number;
  stranger: number;
};

const version = ({ updatedAt }: ProfileData) => updatedAt.toISOString();

const WAYS: Way[] = [
  {
    way: 'open',
    method: 'get',
    path: ({ id }) => `${PROFILES}/${id}`,
    owner: 200,
    stranger: 404,
  },
  {
    way: 'see the photo of',
    method: 'get',
    path: ({ id }) => `${PROFILES}/${id}/photo`,
    owner: 200,
    stranger: 404,
  },
  {
    way: 'change',
    method: 'patch',
    path: ({ id }) => `${PROFILES}/${id}`,
    body: (profile) => ({ title: 'Mine now', updatedAt: version(profile) }),
    owner: 200,
    stranger: 404,
  },
  {
    way: 'replace a text in',
    method: 'post',
    path: () => `${PROFILES}/replace`,
    body: (profile) => ({
      find: 'Developer',
      replacement: 'Designer',
      profiles: [
        {
          id: profile.id,
          updatedAt: version(profile),
          paths: ['basics.label'],
        },
      ],
    }),
    owner: 200,
    stranger: 409,
  },
  {
    way: 'choose a look for',
    method: 'post',
    path: () => `${PROFILES}/look`,
    body: ({ id }) => ({
      profileIds: [id],
      look: { templateId: 'classic', settings: {} },
    }),
    owner: 200,
    stranger: 404,
  },
  {
    way: 'copy',
    method: 'post',
    path: ({ id }) => `${PROFILES}/${id}/duplicate`,
    body: () => ({}),
    owner: 201,
    stranger: 404,
  },
  {
    way: 'share',
    method: 'post',
    path: () => '/api/resume-links',
    body: ({ id }) => ({ profileDataId: id, templateId: 'classic' }),
    owner: 201,
    stranger: 400,
  },
  {
    way: 'tailor',
    method: 'post',
    path: () => '/api/tailorings',
    body: (profile) => ({
      profileId: profile.id,
      updatedAt: version(profile),
      vacancy: 'Backend developer',
      wishes: '',
      language: 'en',
    }),
    owner: 202,
    stranger: 404,
  },
  {
    way: 'delete',
    method: 'delete',
    path: ({ id }) => `${PROFILES}/${id}`,
    owner: 200,
    stranger: 404,
  },
];

/** Every way to a profile, against a real Postgres: a fake would not filter. */
describe('access to profiles (e2e)', () => {
  const keys = generateKeyPairSync('rsa', {
    modulusLength: 2048,
    publicKeyEncoding: { type: 'spki', format: 'pem' },
    privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
  });
  const run = `e2e-access-${process.pid}-${Date.now()}`;
  let people = 0;
  let app: NestExpressApplication;
  let prisma: PrismaService;

  const newPerson = async () => {
    const userId = `${run}-${++people}`;
    await prisma.user.create({ data: { id: userId } });
    const profile = await prisma.profileData.create({
      data: {
        title: 'CV',
        content: { basics: { label: 'Developer', image: PHOTO } },
        createdById: userId,
      },
    });
    const token = sign({ sub: userId, email: 'a@b.co' }, keys.privateKey, {
      algorithm: 'RS256',
      expiresIn: '5m',
    });
    return {
      userId,
      profile,
      send: (method: Method, path: string, body?: object) =>
        request(app.getHttpServer())
          [method](path)
          .set('Authorization', `Bearer ${token}`)
          .send(body),
    };
  };

  beforeAll(async () => {
    process.env.JWT_PUBLIC_KEY = keys.publicKey;
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(ResumeTailor)
      .useValue({ enabled: true, tailor: jest.fn() })
      .overrideProvider(RendererClient)
      .useValue({ sharedPage: () => Promise.resolve('<html>') })
      .compile();
    app = configureApp(
      moduleRef.createNestApplication<NestExpressApplication>(),
    );
    await app.init();
    prisma = app.get(PrismaService);
  });

  afterAll(async () => {
    const createdById = { startsWith: run };
    await prisma.job.deleteMany({ where: { createdById } });
    await prisma.resumeLink.deleteMany({ where: { createdById } });
    await prisma.profileData.deleteMany({ where: { createdById } });
    await prisma.usageCounter.deleteMany({ where: { userId: createdById } });
    await prisma.photo.deleteMany({ where: { userId: createdById } });
    await prisma.user.deleteMany({ where: { id: createdById } });
    await app.close();
  });

  it.each(WAYS)(
    'lets only its owner $way a profile',
    async ({ method, path, body, owner: allowed, stranger: refused }) => {
      const owner = await newPerson();
      const stranger = await newPerson();
      const { profile } = owner;
      const ask = (person: typeof owner) =>
        person.send(method, path(profile), body?.(profile));

      expect((await ask(stranger)).status).toBe(refused);

      await expect(
        prisma.profileData.findUnique({ where: { id: profile.id } }),
      ).resolves.toEqual(profile);
      const createdById = stranger.userId;
      expect(await prisma.profileData.count({ where: { createdById } })).toBe(
        1,
      );
      expect((await ask(owner)).status).toBe(allowed);
    },
  );

  it('gives many profiles one look, each in its own language', async () => {
    const { userId, send } = await newPerson();
    const newProfile = (look?: object) =>
      prisma.profileData.create({
        data: { title: 'CV', content: {}, createdById: userId, look },
      });
    const profiles = [
      await newProfile(),
      await newProfile({
        templateId: 'compact',
        settings: { language: 'es', tagStyle: 'plain' },
      }),
      await newProfile(),
    ];
    // Its readers get the language of the link while the profile has no look
    await prisma.resumeLink.create({
      data: {
        code: `look-${userId}`,
        profileDataId: profiles[2].id,
        access: 'ANYONE',
        followsProfile: true,
        templateId: 'classic',
        settings: { language: 'ru' },
        createdById: userId,
      },
    });
    const give = () =>
      send('post', `${PROFILES}/look`, {
        profileIds: profiles.map(({ id }) => id),
        look: {
          templateId: 'classic',
          settings: { accentColor: '#112233', language: 'en' },
        },
      }).expect(200, { profiles: 3 });
    const read = () =>
      Promise.all(
        profiles.map(({ id }) =>
          prisma.profileData.findUniqueOrThrow({ where: { id } }),
        ),
      );

    await give();
    const looks = await read();
    expect(looks.map(({ look }) => look)).toEqual(
      ['en', 'es', 'ru'].map((language) => ({
        templateId: 'classic',
        settings: { accentColor: '#112233', language },
      })),
    );
    // A tab opened before must not save over it
    expect(looks[0].updatedAt.getTime()).toBeGreaterThan(
      profiles[0].updatedAt.getTime(),
    );
    // The same look again is no change
    await give();
    expect(await read()).toEqual(looks);
  });

  it('suggests a title that no other profile of the user has', async () => {
    const { userId: createdById, send } = await newPerson();
    const { userId: other } = await newPerson();
    const add = (title: string, owner: string) =>
      prisma.profileData.create({
        data: { title, content: {}, createdById: owner },
      });
    await add('100% mine', createdById);
    await add('100% MINE 2', createdById);
    await add('Of a stranger', other);
    const free = async (title: string) => {
      const query = new URLSearchParams({ title }).toString();
      const path = `${PROFILES}/free-title?${query}`;
      return ((await send('get', path).expect(200)).body as { title: string })
        .title;
    };

    expect(await free('100% mine')).toBe('100% mine 3');
    expect(await free('Of a stranger')).toBe('Of a stranger');
    await send('get', `${PROFILES}/free-title`).expect(400);
  });

  it('lists and searches only the profiles of the user', async () => {
    const person = await newPerson();
    const other = await newPerson();

    const list = await person.send('get', `${PROFILES}?q=CV`).expect(200);
    const found = await person
      .send('post', `${PROFILES}/replace/preview`, {
        find: 'Developer',
        replacement: 'Designer',
      })
      .expect(200);
    const chosen = await person
      .send('post', `${PROFILES}/replace/preview`, {
        find: 'Developer',
        replacement: 'Designer',
        profileIds: [person.profile.id, other.profile.id],
      })
      .expect(200);

    const ids = ({ id }: { id: string }) => id;
    const { items } = list.body as { items: { id: string }[] };
    expect(items.map(ids)).toEqual([person.profile.id]);
    for (const { body } of [found, chosen]) {
      const { profiles } = body as { profiles: { id: string }[] };
      expect(profiles.map(ids)).toEqual([person.profile.id]);
    }
  });
});
