import { randomUUID } from 'node:crypto';
import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { PrismaModule } from '../src/prisma.module';
import { PrismaService } from '../src/prisma.service';
import { RendererClient, RendererRefusal } from '../src/prints/renderer-client';
import { CompanyLookService } from '../src/profile-data/company-look.service';
import { ProfileDataModule } from '../src/profile-data/profile-data.module';
import { ProfileDataService } from '../src/profile-data/profile-data.service';
import type { ResumeLookDto } from '../src/resume-settings/resume-settings.dto';

/** Against a real Postgres: the looks are changed in SQL. */
describe('look of a company (e2e)', () => {
  const run = `e2e-look-${process.pid}-${Date.now()}`;
  const sharedPage = jest.fn(() => Promise.resolve('<html>'));
  let close: () => Promise<void>;
  let prisma: PrismaService;
  let looks: CompanyLookService;
  let profiles: ProfileDataService;

  const LOOK: ResumeLookDto = {
    templateId: 'banner',
    settings: { accentColor: '#7a0b0e', font: 'inter', language: 'es' },
  };
  const OWN: ResumeLookDto = {
    templateId: 'simple',
    settings: { language: 'ru' },
  };

  const newPerson = async (
    organizationId?: string,
    role?: 'OWNER' | 'MANAGER',
  ) => {
    const userId = `${run}-${randomUUID()}`;
    await prisma.user.create({ data: { id: userId, organizationId } });
    if (organizationId && role) {
      await prisma.organizationManager.create({
        data: { userId, organizationId, role },
      });
    }
    return userId;
  };
  const newCompany = async () => {
    const { id } = await prisma.organization.create({
      data: { name: run, limitsId: `${run}-${randomUUID()}` },
    });
    return { id, owner: await newPerson(id, 'OWNER') };
  };
  const RUSSIAN = {
    basics: { summary: 'Опыт в разработке на Java и Kotlin для банков' },
  };
  const inLanguage = (language: 'en' | 'es' | 'ru') => ({
    ...LOOK,
    settings: { ...LOOK.settings, language },
  });
  const add = (userId: string, look?: ResumeLookDto, content = {}) =>
    profiles.create(
      { userId, limitsId: userId },
      { title: 'CV', content, look },
    );
  const lookOf = async (id: string) =>
    (await prisma.profileData.findUniqueOrThrow({ where: { id } })).look;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [PrismaModule, ProfileDataModule],
    })
      .overrideProvider(RendererClient)
      .useValue({ sharedPage })
      .compile();
    await moduleRef.init();
    close = () => moduleRef.close();
    prisma = moduleRef.get(PrismaService);
    looks = moduleRef.get(CompanyLookService);
    profiles = moduleRef.get(ProfileDataService);
  });

  afterAll(async () => {
    const startsWith = run;
    await prisma.profileData.deleteMany({
      where: { createdById: { startsWith } },
    });
    await prisma.organizationManager.deleteMany({
      where: { userId: { startsWith } },
    });
    await prisma.user.deleteMany({ where: { id: { startsWith } } });
    await prisma.organization.deleteMany({ where: { name: run } });
    await close();
  });

  it('is what a new profile starts with, unless it comes with its own', async () => {
    const { id, owner } = await newCompany();
    const manager = await newPerson(id, 'MANAGER');
    const stranger = await newPerson();
    expect((await add(manager)).look).toBeNull();

    await looks.set(owner, { look: LOOK });
    await expect(looks.find(manager)).resolves.toEqual({ look: LOOK });
    expect((await add(manager)).look).toEqual(LOOK);
    expect((await add(manager, OWN)).look).toEqual(OWN);
    expect((await add(manager, undefined, RUSSIAN)).look).toEqual(
      inLanguage('ru'),
    );
    expect((await add(manager, OWN, RUSSIAN)).look).toEqual(OWN);
    expect((await add(stranger)).look).toBeNull();

    await looks.set(owner, { look: null });
    await expect(looks.find(owner)).resolves.toEqual({ look: null });
    expect((await add(manager)).look).toBeNull();
  });

  it('is given to all profiles of the company, which keep their languages', async () => {
    const { owner } = await newCompany();
    const other = await newCompany();
    const [bare, styled] = [await add(owner), await add(owner, OWN)];
    const russian = await add(owner, undefined, RUSSIAN);
    const spanish = await add(
      owner,
      { templateId: 'simple', settings: { language: 'es' } },
      RUSSIAN,
    );
    const foreign = await add(other.owner, OWN);
    await expect(looks.apply(owner)).rejects.toThrow(BadRequestException);

    await looks.set(owner, { look: LOOK });
    expect(await lookOf(styled.id)).toEqual(OWN);
    await expect(looks.apply(owner)).resolves.toEqual({ profiles: 4 });
    expect(await lookOf(bare.id)).toEqual(LOOK);
    expect(await lookOf(styled.id)).toEqual(inLanguage('ru'));
    expect(await lookOf(russian.id)).toEqual(inLanguage('ru'));
    // Chosen before, whatever the text says
    expect(await lookOf(spanish.id)).toEqual(inLanguage('es'));
    expect(await lookOf(foreign.id)).toEqual(OWN);
  });

  it('is chosen by the owner only, from the templates there are', async () => {
    const { id, owner } = await newCompany();
    const manager = await newPerson(id, 'MANAGER');
    const employee = await newPerson(id);
    for (const userId of [manager, employee, await newPerson()]) {
      await expect(looks.set(userId, { look: LOOK })).rejects.toThrow(
        ForbiddenException,
      );
      await expect(looks.apply(userId)).rejects.toThrow(ForbiddenException);
    }
    await expect(looks.find(employee)).rejects.toThrow(ForbiddenException);

    sharedPage.mockRejectedValueOnce(new RendererRefusal(404));
    await expect(looks.set(owner, { look: LOOK })).rejects.toThrow(
      BadRequestException,
    );
    await expect(looks.find(owner)).resolves.toEqual({ look: null });
  });
});
