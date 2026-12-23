import { generateKeyPairSync } from 'node:crypto';
import { INestApplication } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { sign } from 'jsonwebtoken';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../app.module';
import { configureApp } from '../configure-app';
import { PrismaService } from '../prisma.service';

const keys = generateKeyPairSync('rsa', {
  modulusLength: 2048,
  publicKeyEncoding: { type: 'spki', format: 'pem' },
  privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
});

const tokenOf = (userId: string) =>
  sign({ sub: userId, email: `${userId}@example.com` }, keys.privateKey, {
    algorithm: 'RS256',
    expiresIn: '5m',
  });

type Row = {
  userId: string;
  profileList?: object;
  print?: object;
  language?: string;
  warnAboutReaders?: boolean;
};

describe('/api/preferences', () => {
  let app: INestApplication<App>;
  const previousKey = process.env.JWT_PUBLIC_KEY;
  const rows = new Map<string, Row>();
  const deleted = new Set<string>();

  const prisma = {
    $executeRaw: () => Promise.resolve(0),
    $transaction: (run: (tx: unknown) => Promise<unknown>) => run(prisma),
    user: {
      upsert: ({ where: { id } }: { where: { id: string } }) =>
        Promise.resolve({ id, deletedAt: deleted.has(id) ? new Date() : null }),
    },
    userPreferences: {
      findUnique: ({ where }: { where: { userId: string } }) =>
        Promise.resolve(rows.get(where.userId) ?? null),
      upsert: (args: {
        where: { userId: string };
        create: Row;
        update: Partial<Row>;
      }) => {
        const { userId } = args.where;
        const stored = rows.get(userId);
        const row = stored ? { ...stored, ...args.update } : args.create;
        rows.set(userId, row);
        return Promise.resolve(row);
      },
    },
  };

  beforeAll(async () => {
    process.env.JWT_PUBLIC_KEY = keys.publicKey;
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PrismaService)
      .useValue(prisma)
      .compile();
    app = configureApp(
      moduleRef.createNestApplication<NestExpressApplication>(),
    );
    await app.init();
  });

  afterAll(async () => {
    await app.close();
    if (previousKey === undefined) delete process.env.JWT_PUBLIC_KEY;
    else process.env.JWT_PUBLIC_KEY = previousKey;
  });

  beforeEach(() => {
    rows.clear();
    deleted.clear();
  });

  const read = (userId: string) =>
    request(app.getHttpServer())
      .get('/api/preferences')
      .set('Authorization', `Bearer ${tokenOf(userId)}`)
      .expect(200);
  const change = (userId: string, body: object) =>
    request(app.getHttpServer())
      .patch('/api/preferences')
      .set('Authorization', `Bearer ${tokenOf(userId)}`)
      .send(body);

  const profileList = { sort: 'title_asc', group: 'project' };
  const print = {
    templateId: 'classic',
    settings: {
      accentColor: '#0f766e',
      showPhoto: false,
      sectionOrder: ['work', 'skills'],
    },
  };

  it('is empty until the user has chosen', async () => {
    expect((await read('user-a')).body).toEqual({
      profileList: null,
      print: null,
      language: null,
      warnAboutReaders: null,
    });
  });

  it('changes one part and leaves the other', async () => {
    await change('user-a', { profileList }).expect(204);
    await change('user-a', { print }).expect(204);
    expect((await read('user-a')).body).toEqual({
      profileList,
      print,
      language: null,
      warnAboutReaders: null,
    });
  });

  it('replaces a part as a whole, so a group can be taken away', async () => {
    await change('user-a', { profileList, print }).expect(204);
    await change('user-a', { profileList: { sort: 'title_asc' } }).expect(204);
    expect((await read('user-a')).body).toEqual({
      profileList: { sort: 'title_asc' },
      print,
      language: null,
      warnAboutReaders: null,
    });
  });

  it('keeps the language of the interface next to the rest', async () => {
    await change('user-a', { print }).expect(204);
    await change('user-a', { language: 'ru' }).expect(204);
    expect((await read('user-a')).body).toEqual({
      profileList: null,
      print,
      language: 'ru',
      warnAboutReaders: null,
    });
  });

  it.each([false, true])(
    'keeps the choice to be asked about readers: %s',
    async (warnAboutReaders) => {
      await change('user-a', { warnAboutReaders }).expect(204);
      await change('user-a', { print }).expect(204);
      expect((await read('user-a')).body).toMatchObject({
        print,
        warnAboutReaders,
      });
    },
  );

  it('keeps users apart', async () => {
    await change('user-a', { profileList }).expect(204);
    expect((await read('user-b')).body).toEqual({
      profileList: null,
      print: null,
      language: null,
      warnAboutReaders: null,
    });
  });

  it('stores nothing for a deleted user', async () => {
    deleted.add('user-a');
    await change('user-a', { profileList }).expect(401);
    expect(rows.size).toBe(0);
  });

  it('is for signed-in users only', async () => {
    const server = app.getHttpServer();
    await request(server).get('/api/preferences').expect(401);
    await request(server).patch('/api/preferences').send({}).expect(401);
  });

  it.each([
    ['an unknown part', { theme: 'dark' }],
    ['null for a part', { profileList: null }],
    ['a list for a part', { profileList: [profileList] }],
    ['an unknown sort', { profileList: { sort: 'id' } }],
    ['an unknown group', { profileList: { sort: 'title_asc', group: 'id' } }],
    ['a print without settings', { print: { templateId: 'classic' } }],
    ['a template that is a path', { print: { ...print, templateId: '../x' } }],
    ['an unknown setting', { print: { settings: { splitText: true } } }],
    [
      'an unknown section',
      { print: { settings: { sectionOrder: ['hobbies'] } } },
    ],
    [
      'a section named twice',
      { print: { settings: { sectionOrder: ['work', 'work'] } } },
    ],
    ['a language we do not have', { language: 'de' }],
    ['null for the language', { language: null }],
    ['a text for a yes or no', { warnAboutReaders: 'false' }],
    ['a wrong colour', { print: { settings: { accentColor: 'red' } } }],
  ])('refuses %s', async (_name, body) => {
    await change('user-a', body).expect(400);
    expect(rows.size).toBe(0);
  });
});
