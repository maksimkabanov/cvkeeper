import { generateKeyPairSync } from 'node:crypto';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { sign } from 'jsonwebtoken';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/configure-app';
import { MY_DATA_PAGE } from '../src/my-data/my-data.service';
import { PrismaService } from '../src/prisma.service';

type Part = 'profiles' | 'offered-profiles' | 'vacancies';
type Item = { title: string; project?: string; content?: object };
type Page = { items: Item[]; nextCursor: string | null };

const keys = generateKeyPairSync('rsa', {
  modulusLength: 2048,
  publicKeyEncoding: { type: 'spki', format: 'pem' },
  privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
});

describe('the data of a user as a file (e2e)', () => {
  const run = `e2e-my-data-${process.pid}-${Date.now()}`;
  let app: NestExpressApplication;
  let prisma: PrismaService;
  let count = 0;

  const newPerson = async (organizationId?: string) => {
    const userId = `${run}-${++count}`;
    await prisma.user.create({ data: { id: userId, organizationId } });
    const token = sign({ sub: userId, email: 'a@b.co' }, keys.privateKey, {
      algorithm: 'RS256',
      expiresIn: '5m',
    });
    const page = async (part: Part, cursor?: string | null) =>
      (
        await request(app.getHttpServer())
          .get(`/api/my-data/${part}`)
          .query(cursor ? { cursor } : {})
          .set('Authorization', `Bearer ${token}`)
          .expect(200)
      ).body as Page;
    return { userId, page };
  };
  const titles = ({ items }: Page) => items.map(({ title }) => title).sort();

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
    const startsWith = run;
    await prisma.vacancy.deleteMany({ where: { userId: { startsWith } } });
    await prisma.profileData.deleteMany({
      where: { createdById: { startsWith } },
    });
    await prisma.organization.deleteMany({ where: { name: run } });
    await prisma.user.deleteMany({ where: { id: { startsWith } } });
    await app.close();
  });

  it('holds each profile once, also one changed between the pages', async () => {
    const { userId, page } = await newPerson();
    const stranger = await newPerson();
    const all = Array.from({ length: MY_DATA_PAGE + 2 }, (_, i) => `CV ${i}`);
    await prisma.profileData.createMany({
      data: all.map((title) => ({
        title,
        content: { basics: { name: title } },
        createdById: userId,
      })),
    });
    const first = await page('profiles');
    expect(first.items).toHaveLength(MY_DATA_PAGE);
    expect(first.items[0].content).toEqual({
      basics: { name: first.items[0].title },
    });
    // The rest become the latest, and so does one that was told already
    const late = all.filter((title) => !titles(first).includes(title));
    await prisma.profileData.updateMany({
      where: {
        createdById: userId,
        title: { in: [late[0], first.items[0].title] },
      },
      data: { project: 'x' },
    });
    const last = await page('profiles', first.nextCursor);
    expect(titles(last)).toEqual(late.sort());
    expect(last.nextCursor).toBeNull();
    expect((await stranger.page('profiles')).items).toEqual([]);
  });

  it('holds the vacancies of the user alone', async () => {
    const { userId, page } = await newPerson();
    const stranger = await newPerson();
    await prisma.vacancy.create({
      data: {
        userId,
        hash: 'x',
        text: 'The text',
        title: 'Go developer',
        company: 'Acme',
        usedAt: new Date(),
      },
    });
    expect((await page('vacancies')).items).toMatchObject([
      { title: 'Go developer', company: 'Acme', text: 'The text' },
    ]);
    expect((await stranger.page('vacancies')).items).toEqual([]);
  });

  it('holds of a company what the account sees of it', async () => {
    const { id: organizationId } = await prisma.organization.create({
      data: { name: run, limitsId: run },
    });
    const manager = await newPerson(organizationId);
    const ada = await newPerson(organizationId);
    await prisma.organizationManager.create({
      data: { userId: manager.userId, organizationId, role: 'OWNER' },
    });
    const { id: employeeId } = await prisma.employee.create({
      data: { organizationId, fullName: 'Ada', userId: ada.userId },
    });
    const profile = {
      content: {},
      project: 'A client',
      createdById: manager.userId,
      organizationId,
      employeeId,
    };
    await prisma.profileData.createMany({
      data: [
        { ...profile, title: 'Internal' },
        {
          ...profile,
          title: 'Shared',
          visibility: 'SHARED_WITH_EMPLOYEE' as const,
        },
      ],
    });
    await prisma.profileDraft.createMany({
      data: (['DRAFT', 'PENDING'] as const).map((status) => ({
        title: status,
        status,
        content: {},
        organizationId,
        employeeId,
      })),
    });

    expect(titles(await manager.page('profiles'))).toEqual([
      'Internal',
      'Shared',
    ]);
    // The client is a note of the company
    expect((await ada.page('profiles')).items).toMatchObject([
      { title: 'Shared', project: '' },
    ]);
    expect(titles(await manager.page('offered-profiles'))).toEqual(['PENDING']);
    expect(titles(await ada.page('offered-profiles'))).toEqual([
      'DRAFT',
      'PENDING',
    ]);
  });
});
