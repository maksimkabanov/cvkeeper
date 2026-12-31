import { generateKeyPairSync, randomUUID } from 'node:crypto';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { sign } from 'jsonwebtoken';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/configure-app';
import {
  UNUSED_PHOTO_KEPT_MS,
  UnusedPhotos,
} from '../src/photos/unused-photos';
import { storePhoto } from '../src/photos/stored-photos';
import { PrismaService } from '../src/prisma.service';
import {
  RendererClient,
  type RenderRequest,
} from '../src/prints/renderer-client';
import { deleteUserData } from './delete-user-data';

const PHOTOS = '/api/photos';
const PROFILES = '/api/profile-data';
const photo = (text: string) =>
  `data:image/jpeg;base64,${Buffer.from(text).toString('base64')}`;

type Method = 'get' | 'post' | 'patch';

/** Photos apart from the documents, against a real Postgres. */
describe('photos (e2e)', () => {
  const keys = generateKeyPairSync('rsa', {
    modulusLength: 2048,
    publicKeyEncoding: { type: 'spki', format: 'pem' },
    privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
  });
  const run = `e2e-photos-${process.pid}-${Date.now()}`;
  let people = 0;
  let app: NestExpressApplication;
  let prisma: PrismaService;

  const newPerson = async () => {
    const userId = `${run}-${++people}`;
    await prisma.user.create({ data: { id: userId } });
    const token = sign({ sub: userId, email: 'a@b.co' }, keys.privateKey, {
      algorithm: 'RS256',
      expiresIn: '5m',
    });
    const send = (method: Method, path: string, body?: object) =>
      request(app.getHttpServer())
        [method](path)
        .set('Authorization', `Bearer ${token}`)
        .send(body);
    /** The address of a photo that no document names yet. */
    const upload = async (text = 'a photo') => {
      const content = { basics: { image: photo(text) } };
      return (await storePhoto(prisma, userId, content)).basics.image;
    };
    const profile = (image: string) =>
      send('post', PROFILES, {
        title: 'CV',
        content: { basics: { name: 'Jane', image } },
      });
    return { userId, send, upload, profile };
  };
  const idOf = (url: string) => url.slice(PHOTOS.length + 1);
  const isKept = async (url: string) =>
    (await prisma.photo.count({ where: { id: idOf(url) } })) === 1;

  beforeAll(async () => {
    process.env.JWT_PUBLIC_KEY = keys.publicKey;
    process.env.COMPANIES_ENABLED = 'true';
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(RendererClient)
      .useValue({
        templates: () => Promise.resolve([{ id: 'classic' }]),
        sharedPage: (asked: RenderRequest) =>
          Promise.resolve(JSON.stringify(asked)),
      })
      .compile();
    app = configureApp(
      moduleRef.createNestApplication<NestExpressApplication>(),
    );
    await app.init();
    prisma = app.get(PrismaService);
  });

  afterAll(async () => {
    for (let index = 1; index <= people; index++) {
      await deleteUserData(app, `${run}-${index}`);
    }
    await app.close();
  });

  it('shows an uploaded photo to its owner only', async () => {
    const owner = await newPerson();
    const stranger = await newPerson();
    const url = await owner.upload();

    const { body, headers } = await owner.send('get', url).expect(200);
    expect(body).toEqual(Buffer.from('a photo'));
    expect(headers['content-type']).toBe('image/jpeg');
    await stranger.send('get', url).expect(404);
  });

  it('stores the same photo once for each owner', async () => {
    const [one, other] = [await newPerson(), await newPerson()];
    const url = await one.upload();

    expect(await one.upload()).toBe(url);
    expect(await one.upload('another')).not.toBe(url);
    expect(await other.upload()).not.toBe(url);
  });

  it('refuses a resume with a photo of somebody else', async () => {
    const [owner, stranger] = [await newPerson(), await newPerson()];
    const url = await owner.upload();

    await stranger.profile(url).expect(400);
    await stranger.profile(`${PHOTOS}/${randomUUID()}`).expect(400);

    const { body } = await stranger.profile(photo('own')).expect(201);
    const { id, updatedAt } = body as { id: string; updatedAt: string };
    await stranger
      .send('patch', `${PROFILES}/${id}`, {
        content: { basics: { image: url } },
        updatedAt,
      })
      .expect(400);
    await owner.profile(url).expect(201);
  });

  it('takes a photo out of a document it is sent, once for all copies', async () => {
    const { send, upload, profile } = await newPerson();
    const { body } = await profile(photo('inside')).expect(201);
    type Saved = {
      id: string;
      updatedAt: string;
      content: { basics: { name: string; image: string } };
    };
    const { id, updatedAt, content } = body as Saved;
    const url = await upload('inside');
    expect(content).toEqual({ basics: { name: 'Jane', image: url } });

    const changed = await send('patch', `${PROFILES}/${id}`, {
      content: { basics: { image: photo('next') } },
      updatedAt,
    }).expect(200);
    expect((changed.body as Saved).content.basics.image).toBe(
      await upload('next'),
    );
  });

  it.each([
    ['an old version', '2020-01-01T00:00:00.000Z', 409],
    ['somebody else', undefined, 404],
  ])('keeps no photo of a refused save: %s', async (_what, version, status) => {
    const owner = await newPerson();
    const sender = version ? owner : await newPerson();
    const { body } = await owner.profile(photo('first')).expect(201);
    const { id, updatedAt } = body as { id: string; updatedAt: string };
    const count = () =>
      prisma.photo.count({ where: { userId: sender.userId } });
    const before = await count();

    await sender
      .send('patch', `${PROFILES}/${id}`, {
        content: { basics: { image: photo('refused') } },
        updatedAt: version ?? updatedAt,
      })
      .expect(status);
    expect(await count()).toBe(before);
  });

  it.each([
    ['an uploaded photo', true],
    ['a photo inside of the document', false],
  ])('gives readers and the file of the data %s', async (_what, apart) => {
    const { userId, send, upload, profile } = await newPerson();
    const image = photo('a photo');
    const { body } = await profile(await upload()).expect(201);
    if (!apart) {
      // As stored before photos were kept apart
      await prisma.profileData.updateMany({
        where: { createdById: userId },
        data: { content: { basics: { image } } },
      });
    }
    const link = await prisma.resumeLink.create({
      data: {
        code: randomUUID().replaceAll('-', '').slice(0, 22),
        profileDataId: (body as { id: string }).id,
        createdById: userId,
        templateId: 'classic',
        settings: {},
        access: 'ANYONE',
      },
    });

    const page = await request(app.getHttpServer())
      .get(`/api/shared-resumes/${link.code}`)
      .query({ ticket: randomUUID() })
      .expect(200);
    const { html } = page.body as { html: string };
    const { data } = JSON.parse(html) as { data: unknown };
    expect(data).toMatchObject({ basics: { image } });

    const mine = await send('get', '/api/my-data/profiles').expect(200);
    expect(mine.body).toMatchObject({
      items: [{ content: { basics: { image } } }],
    });
  });

  it('gives the photos of a person to the company they make', async () => {
    const { userId, send, upload, profile } = await newPerson();
    const url = await upload();
    await send('post', '/api/company', {
      name: 'Studio',
      accepted: true,
    }).expect(201);

    await send('get', url).expect(200);
    await profile(url).expect(201);
    await deleteUserData(app, userId);
    expect(await isKept(url)).toBe(false);
  });

  it('deletes a photo no resume has named for a week', async () => {
    const { userId, upload, profile } = await newPerson();
    const [used, unused, fresh] = [
      await upload('used'),
      await upload('unused'),
      await upload('fresh'),
    ];
    await profile(used).expect(201);
    await prisma.photo.updateMany({
      where: { id: { in: [idOf(used), idOf(unused)] } },
      data: { usedAt: new Date(Date.now() - UNUSED_PHOTO_KEPT_MS - 1) },
    });

    await app.get(UnusedPhotos).deleteUnused();

    expect(await Promise.all([used, unused, fresh].map(isKept))).toEqual([
      true,
      false,
      true,
    ]);

    // Taken out of its resume now, it has a week from now on
    await prisma.profileData.deleteMany({ where: { createdById: userId } });
    await app.get(UnusedPhotos).deleteUnused();
    expect(await isKept(used)).toBe(true);
  });

  it('gives an account the company has stopped no photos', async () => {
    const { userId, send, upload } = await newPerson();
    await send('post', '/api/company', { name: 'Studio', accepted: true });
    const url = await upload();
    await prisma.user.update({
      where: { id: userId },
      data: { deactivatedAt: new Date() },
    });

    const { headers } = await send('get', url).expect(404);
    // Or the browser would keep the refusal
    expect(headers['cache-control'] ?? '').not.toContain('immutable');
  });

  it('refuses a resume the renderer could not take with its photo', async () => {
    const { send, upload } = await newPerson();
    const work = Array.from({ length: 50 }, () => ({
      highlights: Array.from({ length: 19 }, () => 'a'.repeat(1000)),
    }));
    const save = (image?: string) =>
      send('post', PROFILES, {
        title: 'CV',
        content: { basics: { image }, work },
      });

    await save(await upload('p'.repeat(100_000))).expect(413);
    await save().expect(201);
  });
});
