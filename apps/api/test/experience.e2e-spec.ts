import { generateKeyPairSync } from 'node:crypto';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { sign } from 'jsonwebtoken';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/configure-app';
import type { ExperienceDto } from '../src/experience/experience.dto';
import { PrismaService } from '../src/prisma.service';
import type { SkillListDto } from '../src/skills/skills.dto';
import { deleteUserData } from './delete-user-data';

const EXPERIENCE = '/api/experience';

/** Against a real Postgres, which keeps the versions apart. */
describe('experience of a person (e2e)', () => {
  const keys = generateKeyPairSync('rsa', {
    modulusLength: 2048,
    publicKeyEncoding: { type: 'spki', format: 'pem' },
    privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
  });
  const run = `e2e-experience-${process.pid}-${Date.now()}`;
  let accounts = 0;
  let app: NestExpressApplication;
  let prisma: PrismaService;

  const newPerson = async () => {
    const userId = `${run}-${++accounts}`;
    await prisma.user.create({ data: { id: userId } });
    const token = sign({ sub: userId, email: 'a@b.co' }, keys.privateKey, {
      algorithm: 'RS256',
      expiresIn: '5m',
    });
    const get = (path = EXPERIENCE) =>
      request(app.getHttpServer())
        .get(path)
        .set('Authorization', `Bearer ${token}`);
    const put = (content: object, updatedAt?: string | null) =>
      request(app.getHttpServer())
        .put(EXPERIENCE)
        .set('Authorization', `Bearer ${token}`)
        .send({ content, updatedAt });
    return {
      userId,
      get,
      put,
      save: async (content: object, updatedAt?: string) =>
        (await put(content, updatedAt).expect(200)).body as {
          content: object;
          updatedAt: string;
        },
      stored: async () => (await get().expect(200)).body as ExperienceDto,
    };
  };

  const ACME = { work: [{ id: 'acme', name: 'Acme', highlights: ['Led'] }] };
  const GLOBEX = { work: [{ id: 'globex', name: 'Globex' }] };

  beforeAll(async () => {
    process.env.JWT_PUBLIC_KEY = keys.publicKey;
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = configureApp(
      moduleRef.createNestApplication<NestExpressApplication>(),
    );
    await app.init();
    prisma = app.get(PrismaService);
  });

  afterAll(async () => {
    const ours = { userId: { startsWith: run } };
    await prisma.experience.deleteMany({ where: ours });
    await prisma.skillGroup.deleteMany({ where: ours });
    await prisma.personSkill.deleteMany({ where: ours });
    await prisma.user.deleteMany({ where: { id: { startsWith: run } } });
    await prisma.organization.deleteMany({ where: { limitsId: run } });
    await app.close();
  });

  it('is empty at first, then keeps what is saved, for its person only', async () => {
    const person = await newPerson();
    const other = await newPerson();
    expect(await person.stored()).toEqual({ content: {}, updatedAt: null });

    const first = await person.save(ACME);
    expect(await person.stored()).toEqual(first);
    const second = await person.save(GLOBEX, first.updatedAt);

    expect(second.content).toEqual(GLOBEX);
    expect(await person.stored()).toEqual(second);
    expect((await other.stored()).content).toEqual({});
  });

  it('refuses to save over a version the page has not seen', async () => {
    const person = await newPerson();
    const first = await person.save(ACME);

    // Another tab that saw nothing yet, then one that saw another version
    await person.put(GLOBEX).expect(409);
    await person.put(GLOBEX, '2020-01-01T00:00:00.000Z').expect(409);

    expect(await person.stored()).toEqual(first);
  });

  it('stores one of two first saves sent together', async () => {
    const person = await newPerson();

    const answers = await Promise.all([person.put(ACME), person.put(GLOBEX)]);

    expect(answers.map(({ status }) => status).sort()).toEqual([200, 409]);
  });

  it.each([
    ['a name and contacts', { basics: { name: 'Ann' } }],
    ['skills', { skills: [{ name: 'Go' }] }],
    ['an unknown field', { work: [{ salary: '1' }] }],
    ['two jobs of one id', { work: [{ id: 'a' }, { id: 'a' }] }],
    ['a project of no job', { projects: [{ name: 'Site', workId: 'gone' }] }],
  ])('refuses %s', async (_what, content) => {
    const person = await newPerson();
    await person.put(content).expect(400);
  });

  it('gives its technologies to the list of skills', async () => {
    const person = await newPerson();
    await person.save({
      work: [{ id: 'acme', keywords: ['Kafka'] }],
      projects: [{ name: 'Site', keywords: ['Vite'] }],
    });

    const { skills } = (await person.get('/api/skills').expect(200))
      .body as SkillListDto;

    expect(skills.map(({ name }) => name)).toEqual(['Kafka', 'Vite']);
  });

  it('can be read but not changed once its person is in a company', async () => {
    const person = await newPerson();
    const before = await person.save(ACME);
    const { id } = await prisma.organization.create({
      data: { name: run, limitsId: run },
    });
    await prisma.user.update({
      where: { id: person.userId },
      data: { organizationId: id },
    });

    await person.put(GLOBEX, before.updatedAt).expect(403);
    expect(await person.stored()).toEqual(before);
  });

  it('goes with the account and does not come back', async () => {
    const person = await newPerson();
    await person.save(ACME);

    await deleteUserData(app, person.userId);

    const where = { userId: person.userId };
    expect(await prisma.experience.count({ where })).toBe(0);
    // Its access token is still valid
    await person.put(ACME).expect(401);
  });
});
