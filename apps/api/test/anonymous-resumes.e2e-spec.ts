import { generateKeyPairSync } from 'node:crypto';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { sign } from 'jsonwebtoken';
import request from 'supertest';
import { CLIENT_NAMES_MAX } from '../src/anonymous-resumes/anonymous-resumes.service';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/configure-app';
import {
  RendererClient,
  type RenderRequest,
} from '../src/prints/renderer-client';
import { PrismaService } from '../src/prisma.service';
import { OpenLinks } from '../src/resume-links/open-links';
import { SharedPdfsService } from '../src/resume-links/shared-pdfs.service';
import { UsersService } from '../src/users/users.service';

const BRAND = '/api/company/brand';
const NAMES = '/api/company/client-names';
const ANONYMOUS = '/api/company/anonymous-resume';
const LINKS = '/api/resume-links';

const EMPTY_BRAND = {
  website: '',
  email: '',
  phone: '',
  onNamedResumes: false,
};
const NAMED = '/api/company/named-resume-brand';
const LOGO = 'data:image/png;base64,iVBORw0KGgo=';
const CONTENT = {
  basics: { name: 'Jane Doe', email: 'jane@doe.example' },
  work: [{ name: 'First Bank' }],
};

type Method = 'get' | 'post' | 'put' | 'patch';

/** Against a real Postgres: rights and versions depend on its rows. */
describe('anonymous resumes (e2e)', () => {
  const keys = generateKeyPairSync('rsa', {
    modulusLength: 2048,
    publicKeyEncoding: { type: 'spki', format: 'pem' },
    privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
  });
  const run = `e2e-anonymous-${process.pid}-${Date.now()}`;
  let people = 0;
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

  const newOwner = async () => {
    const owner = await newPerson();
    const { body } = await owner
      .send('post', '/api/company', { name: 'Studio', accepted: true })
      .expect(201);
    return { ...owner, organizationId: (body as { id: string }).id };
  };

  type Person = Pick<Awaited<ReturnType<typeof newPerson>>, 'send'>;

  const addProfile = async ({ send }: Person) => {
    const { body } = await send('post', '/api/profile-data', {
      title: 'CV',
      content: CONTENT,
    }).expect(201);
    return (body as { id: string }).id;
  };

  const newLink = (profileDataId: string, more: object = {}) => ({
    profileDataId,
    templateId: 'classic',
    ...more,
  });

  /** What the renderer is asked to show to a reader of the link. */
  const shownBy = async (code: string) => {
    const { body } = await request(app.getHttpServer())
      .get(`/api/shared-resumes/${code}`)
      .query({ ticket: '7d1f3f8e-6c1c-4c51-9f0c-2b7f4b1a9e10' })
      .expect(200);
    return JSON.parse((body as { html: string }).html) as RenderRequest;
  };

  beforeAll(async () => {
    process.env.JWT_PUBLIC_KEY = keys.publicKey;
    process.env.COMPANIES_ENABLED = 'true';
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(RendererClient)
      .useValue({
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
    delete process.env.COMPANIES_ENABLED;
    const startsWith = run;
    const createdById = { startsWith };
    await prisma.job.deleteMany({ where: { createdById } });
    await prisma.resumeLink.deleteMany({ where: { createdById } });
    await prisma.usageCounter.deleteMany({ where: { userId: createdById } });
    await prisma.profileData.deleteMany({ where: { createdById } });
    await prisma.organization.deleteMany({
      where: { users: { some: { id: createdById } } },
    });
    await prisma.organizationManager.deleteMany({
      where: { userId: createdById },
    });
    await prisma.user.deleteMany({ where: { id: createdById } });
    await app.close();
  });

  it('lets only managers see and change how the company looks', async () => {
    const owner = await newOwner();
    const manager = await newPerson(owner.organizationId, true);
    const colleague = await newPerson(owner.organizationId);
    const stranger = await newPerson();
    const brand = { ...EMPTY_BRAND, logo: LOGO, website: 'studio.example' };

    await owner.send('get', BRAND).expect(200, EMPTY_BRAND);
    await manager.send('put', BRAND, brand).expect(204);
    await owner.send('get', BRAND).expect(200, brand);
    for (const { send } of [colleague, stranger]) {
      await send('get', BRAND).expect(403);
      await send('put', BRAND, EMPTY_BRAND).expect(403);
      await send('put', NAMES, { names: [] }).expect(403);
      await send('post', ANONYMOUS, { data: CONTENT }).expect(403);
    }
    await owner.send('put', BRAND, EMPTY_BRAND).expect(204);
    await owner.send('get', BRAND).expect(200, EMPTY_BRAND);
  });

  it.each([
    [
      'a logo that is too large',
      { logo: LOGO.slice(0, -1) + 'A'.repeat(150_000) },
    ],
    ['a logo of another kind', { logo: 'data:image/svg+xml;base64,AAAA' }],
    ['a logo from the network', { logo: 'https://studio.example/logo.png' }],
    ['a website that is a script', { website: 'javascript:alert(1)' }],
    ['no email', { email: 'studio' }],
  ])('refuses %s', async (_what, part) => {
    const { send } = await newOwner();
    await send('put', BRAND, { ...EMPTY_BRAND, ...part }).expect(400);
  });

  it('does not exist while companies are off', async () => {
    const { send } = await newOwner();
    process.env.COMPANIES_ENABLED = 'false';
    try {
      await send('get', BRAND).expect(404);
      await send('post', ANONYMOUS, { data: CONTENT }).expect(404);
    } finally {
      process.env.COMPANIES_ENABLED = 'true';
    }
  });

  it('remembers names of clients for the whole company, and only for it', async () => {
    const owner = await newOwner();
    const other = await newOwner();
    const workOf = async ({ send }: Person) => {
      const { body } = await send('post', ANONYMOUS, { data: CONTENT });
      return (body as { data: { work: unknown } }).data.work;
    };
    const decide = (shownAs: string, name = 'First Bank') =>
      owner.send('put', NAMES, { names: [{ name, shownAs }] }).expect(204);

    expect(await workOf(owner)).toEqual([{}]);
    await decide('a bank');
    await decide('a large bank', 'FIRST BANK');
    expect(await workOf(owner)).toEqual([{ name: 'a large bank' }]);
    expect(await workOf(other)).toEqual([{}]);
    await decide('');
    expect(await workOf(owner)).toEqual([{}]);
  });

  it('keeps a limited number of names', async () => {
    const { send, organizationId } = await newOwner();
    await prisma.clientName.createMany({
      data: Array.from({ length: CLIENT_NAMES_MAX }, (_, index) => ({
        organizationId,
        key: `name ${index}`,
        name: `Name ${index}`,
        shownAs: 'x',
      })),
    });
    const names = (name: string) => ({ names: [{ name, shownAs: 'y' }] });
    await send('put', NAMES, names('Name 1')).expect(204);
    await send('put', NAMES, names('One more')).expect(400);
  });

  it('shares anonymous resumes of a company only', async () => {
    const person = await newPerson();
    const profile = await addProfile(person);
    await person
      .send('post', LINKS, newLink(profile, { anonymous: true }))
      .expect(400);
    const { body } = await person
      .send('post', LINKS, newLink(profile))
      .expect(201);
    const { id, anonymous } = body as { id: string; anonymous: boolean };
    expect(anonymous).toBe(false);
    await person
      .send('patch', `${LINKS}/${id}`, { anonymous: true })
      .expect(400);
  });

  it('shows readers each change of the company at once', async () => {
    const owner = await newOwner();
    const profile = await addProfile(owner);
    const { body } = await owner
      .send('post', LINKS, newLink(profile))
      .expect(201);
    const { id, code } = body as { id: string; code: string };
    expect((await shownBy(code)).data).toMatchObject(CONTENT);

    await owner
      .send('patch', `${LINKS}/${id}`, { anonymous: true, alias: ' DEV-14 ' })
      .expect(200);
    const first = await shownBy(code);
    expect(JSON.stringify(first)).not.toMatch(/Jane|doe|First Bank/);
    expect(first).toMatchObject({
      data: { basics: { name: 'DEV-14' } },
      brand: { name: 'Studio' },
    });

    await owner.send('put', BRAND, { ...EMPTY_BRAND, logo: LOGO }).expect(204);
    expect((await shownBy(code)).brand).toEqual({ name: 'Studio', logo: LOGO });

    const names = [{ name: 'First Bank', shownAs: 'a bank' }];
    await owner.send('put', NAMES, { names }).expect(204);
    expect((await shownBy(code)).data).toMatchObject({
      work: [{ name: 'a bank' }],
    });

    await owner.send('patch', '/api/company', { name: 'Atelier' }).expect(204);
    expect((await shownBy(code)).brand).toEqual({
      name: 'Atelier',
      logo: LOGO,
    });
  });

  it('stands above resumes with names only when the company wants it', async () => {
    const owner = await newOwner();
    const colleague = await newPerson(owner.organizationId);
    const stranger = await newPerson();
    const profile = await addProfile(owner);
    const { body } = await owner
      .send('post', LINKS, newLink(profile))
      .expect(201);
    const { code } = body as { code: string };
    const logo = { ...EMPTY_BRAND, logo: LOGO };

    await owner.send('put', BRAND, logo).expect(204);
    expect(await shownBy(code)).not.toHaveProperty('brand');
    await colleague.send('get', NAMED).expect(200, {});

    await owner
      .send('put', BRAND, { ...logo, onNamedResumes: true })
      .expect(204);
    // As the workplace of the previous release sends it
    const old = { logo: LOGO, website: '', email: '', phone: '' };
    await owner.send('put', BRAND, old).expect(204);
    const brand = { name: 'Studio', logo: LOGO };
    const shown = await shownBy(code);
    expect(shown.brand).toEqual(brand);
    expect(shown.data).toMatchObject(CONTENT);
    await colleague.send('get', NAMED).expect(200, { brand });
    await stranger.send('get', NAMED).expect(200, {});

    await owner.send('patch', '/api/company', { name: 'Atelier' }).expect(204);
    expect((await shownBy(code)).brand).toEqual({ ...brand, name: 'Atelier' });
    await owner.send('put', BRAND, logo).expect(204);
    expect(await shownBy(code)).not.toHaveProperty('brand');
  });

  it('prints for readers what the page shows', async () => {
    const owner = await newOwner();
    const { body } = await owner
      .send(
        'post',
        LINKS,
        newLink(await addProfile(owner), { anonymous: true }),
      )
      .expect(201);
    const { id, code } = body as { id: string; code: string };
    // Without the wait for the PDF, which no worker prints here
    const pdfs = app.get(SharedPdfsService);
    const look = () => app.get(OpenLinks).open(code, undefined);
    await pdfs.prepare(look, AbortSignal.abort());
    const { file } = await prisma.job.findFirstOrThrow({
      where: { linkId: id },
    });
    const asked = Buffer.from(file ?? []).toString();
    expect(JSON.parse(asked)).toEqual(await shownBy(code));
    expect(asked).not.toMatch(/Jane|doe|First Bank/);
  });

  it('is deleted with the company', async () => {
    const { send, userId, organizationId } = await newOwner();
    await send('put', BRAND, EMPTY_BRAND).expect(204);
    await send('put', NAMES, {
      names: [{ name: 'A', shownAs: 'b' }],
    }).expect(204);
    await app.get(UsersService).deleteUserData(userId);
    const where = { organizationId };
    expect(await prisma.organizationBrand.count({ where })).toBe(0);
    expect(await prisma.clientName.count({ where })).toBe(0);
  });
});
