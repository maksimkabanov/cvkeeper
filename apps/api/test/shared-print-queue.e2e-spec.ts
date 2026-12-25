import { randomBytes } from 'node:crypto';
import {
  ForbiddenException,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { EntitlementsModule } from '../src/entitlements/entitlements.module';
import { FREE_PLAN } from '../src/entitlements/plans';
import { PrismaModule } from '../src/prisma.module';
import { PrismaService } from '../src/prisma.service';
import { RendererClient, RendererRefusal } from '../src/prints/renderer-client';
import { OpenLinks } from '../src/resume-links/open-links';
import { LinkChanged } from '../src/resume-links/open-resume';
import { SharedPdfsService } from '../src/resume-links/shared-pdfs.service';
import {
  FAILURE_KEPT_MS,
  SHARED_PDF_KEPT_MS,
  SharedPrintQueue,
} from '../src/resume-links/shared-print-queue';
import { SharedPrintWorker } from '../src/resume-links/shared-print-worker';
import { UsersModule } from '../src/users/users.module';

const LIMIT = FREE_PLAN.sharedPrints.limit;
const READER = undefined;

/**
 * PDFs for the readers of links against a real Postgres, with two modules that
 * stand for the two containers of a deploy. Deletes every job of the database.
 */
describe('the PDFs of shared resumes (e2e)', () => {
  const renderer = { print: jest.fn() };
  const createContainer = async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [PrismaModule, EntitlementsModule, UsersModule],
      providers: [
        OpenLinks,
        SharedPdfsService,
        SharedPrintQueue,
        SharedPrintWorker,
        { provide: RendererClient, useValue: renderer },
      ],
    }).compile();
    await moduleRef.init();
    return moduleRef;
  };
  const containers: Awaited<ReturnType<typeof createContainer>>[] = [];
  let prisma: PrismaService;
  let owners = 0;
  let owner: string;
  let log: jest.SpyInstance;

  /** The printed document holds what the renderer was asked for. */
  const printed = (request: Uint8Array) => ({
    pdf: Buffer.from(request),
    disposition: 'attachment; filename="Jane.pdf"',
  });
  const share = async (overrides: { access?: 'SIGNED_IN' } = {}) => {
    const { id: profileDataId } = await prisma.profileData.create({
      data: {
        title: 'Jane',
        content: { basics: { name: 'Jane', phone: '+34 600' } },
        createdById: owner,
      },
    });
    return prisma.resumeLink.create({
      data: {
        code: randomBytes(16).toString('base64url'),
        profileDataId,
        hidden: ['phone'],
        access: 'ANYONE',
        templateId: 'classic',
        createdById: owner,
        ...overrides,
      },
    });
  };
  const change = (id: string, name: string) =>
    prisma.profileData.update({
      where: { id },
      data: { content: { basics: { name } } },
    });
  const look =
    (code: string, reader: string | undefined = READER) =>
    () =>
      containers[0].get(OpenLinks).open(code, reader);
  const service = (container = 0) =>
    containers[container].get(SharedPdfsService);
  const prepare = (code: string, container = 0) =>
    service(container).prepare(look(code), new AbortController().signal);
  /** One look, as a reader who has left gets no more. */
  const glance = (code: string) =>
    service().prepare(look(code), AbortSignal.abort());
  const work = (container = 0) =>
    containers[container].get(SharedPrintWorker).runNext();
  const text = async (code: string) =>
    (await service().pdf(await look(code)())).pdf.toString();

  beforeEach(async () => {
    log = jest.spyOn(Logger.prototype, 'error').mockImplementation();
    renderer.print
      .mockReset()
      .mockImplementation((request: Uint8Array) =>
        Promise.resolve(printed(request)),
      );
    containers.push(await createContainer(), await createContainer());
    prisma = containers[0].get(PrismaService);
    await prisma.job.deleteMany();
    owner = `e2e-shared-${process.pid}-${Date.now()}-${++owners}`;
    await prisma.user.create({ data: { id: owner } });
  });

  afterEach(async () => {
    await Promise.all(containers.splice(0).map((each) => each.close()));
    log.mockRestore();
  });

  it('prints a resume once for all readers, without its hidden parts', async () => {
    const { code } = await share();
    containers.forEach((each) => each.get(SharedPrintWorker).start());

    const answers = await Promise.all(
      Array.from({ length: 10 }, (_, index) => prepare(code, index % 2)),
    );

    expect(answers).toEqual(answers.map(() => ({ ready: true })));
    expect(renderer.print).toHaveBeenCalledTimes(1);
    expect(JSON.parse(await text(code))).toEqual({
      templateId: 'classic',
      settings: {},
      data: { basics: { name: 'Jane' } },
    });
  });

  it('prints for the readers of an owner whom the company stopped', async () => {
    const { code } = await share();
    await prisma.user.update({
      where: { id: owner },
      data: { deactivatedAt: new Date() },
    });

    await glance(code);
    await work();

    expect(await text(code)).toContain('Jane');
  });

  it('prints one at a time in both containers', async () => {
    const links = [await share(), await share()];
    for (const { code } of links) await glance(code);
    let finish = () => {};
    renderer.print.mockImplementationOnce(async (request: Uint8Array) => {
      await new Promise<void>((resolve) => (finish = resolve));
      return printed(request);
    });

    const first = work(0);
    while (renderer.print.mock.calls.length === 0) {
      await new Promise((resolve) => setTimeout(resolve, 5));
    }
    expect(await work(1)).toBe(false);
    expect(await glance(links[1].code)).toEqual({
      ready: false,
      waitSeconds: 3,
    });
    finish();
    await first;
    expect(await work(1)).toBe(true);
  });

  it('prints a changed resume again, up to the limit of its owner a day', async () => {
    const link = await share();
    for (let count = 0; count < LIMIT; count += 1) {
      await change(link.profileDataId, `Jane ${count}`);
      await glance(link.code);
      await work();
      expect(await text(link.code)).toContain(`Jane ${count}`);
    }
    // The last one is still there for everybody
    expect(await glance(link.code)).toEqual({ ready: true });

    await change(link.profileDataId, 'One more');
    const refused = expect.objectContaining({
      response: expect.objectContaining({
        code: 'PDF_LIMIT_REACHED',
      }) as unknown,
    }) as unknown;
    await expect(glance(link.code)).rejects.toEqual(refused);
    // Neither an old document nor a new link helps
    await expect(text(link.code)).rejects.toBeInstanceOf(NotFoundException);
    await prisma.resumeLink.delete({ where: { id: link.id } });
    await expect(glance((await share()).code)).rejects.toBeInstanceOf(
      ForbiddenException,
    );
    expect(renderer.print).toHaveBeenCalledTimes(LIMIT);
  });

  it('checks on every request who may have the PDF', async () => {
    const members = await share({ access: 'SIGNED_IN' });
    const open = await share();
    await service().prepare(look(members.code, 'reader'), AbortSignal.abort());
    await glance(open.code);
    await work();
    await work();
    expect(
      await service().pdf(await look(members.code, 'reader')()),
    ).toBeDefined();

    await expect(glance(members.code)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
    await expect(text(members.code)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
    await prisma.user.update({
      where: { id: owner },
      data: { sharingBlockedAt: new Date() },
    });
    await expect(text(open.code)).rejects.toBeInstanceOf(NotFoundException);
  });

  it('adds nothing for a reader who has read an earlier version or a closed link', async () => {
    const link = await share();
    const outdated = await containers[0].get(OpenLinks).open(link.code, READER);
    const add = () => containers[0].get(SharedPrintQueue).add(outdated, {});
    await change(link.profileDataId, 'Jane Doe');
    await glance(link.code);
    await work();

    await expect(add()).rejects.toBeInstanceOf(LinkChanged);
    expect(await text(link.code)).toContain('Jane Doe');

    await prisma.resumeLink.delete({ where: { id: link.id } });
    await expect(add()).rejects.toBeInstanceOf(LinkChanged);
    const { value } = await prisma.usageCounter.findFirstOrThrow({
      where: { userId: owner },
    });
    expect(value).toBe(1);
  });

  it('lets the owner close a link while readers ask for its PDF', async () => {
    for (let round = 0; round < 10; round += 1) {
      const link = await share();
      await glance(link.code);
      await change(link.profileDataId, 'Jane Doe');
      const readers = [0, 1, 0, 1].map((container) =>
        service(container)
          .prepare(look(link.code), AbortSignal.abort())
          .catch((error: unknown) => error),
      );
      await prisma.resumeLink.delete({ where: { id: link.id } });
      for (const answer of await Promise.all(readers)) {
        if (answer instanceof Error) {
          expect(answer).toBeInstanceOf(NotFoundException);
        }
      }
      // The next round has a limit of its own
      await prisma.usageCounter.deleteMany({ where: { userId: owner } });
    }
  });

  it('deletes the PDF with its link', async () => {
    const link = await share();
    await glance(link.code);
    await work();
    await prisma.resumeLink.delete({ where: { id: link.id } });
    expect(await prisma.job.count()).toBe(0);
  });

  it('cleans up PDFs of earlier versions and old ones, and no others', async () => {
    const [current, changed, old] = [
      await share(),
      await share(),
      await share(),
    ];
    for (const { code } of [current, changed, old]) {
      await glance(code);
      await work();
    }
    await change(changed.profileDataId, 'Jane without a secret');
    await prisma.job.updateMany({
      where: { linkId: old.id },
      data: { finishedAt: new Date(Date.now() - SHARED_PDF_KEPT_MS - 1_000) },
    });

    await containers[0].get(SharedPrintQueue).cleanUp();

    const left = await prisma.job.findMany({ select: { linkId: true } });
    expect(left).toEqual([{ linkId: current.id }]);
  });

  it('tries a print twice, then not for every reader, and counts it', async () => {
    const link = await share();
    renderer.print.mockRejectedValue(new Error('away'));
    await glance(link.code);
    await work();
    await prisma.job.updateMany({ data: { lockedUntil: null } });
    await work();
    expect(renderer.print).toHaveBeenCalledTimes(2);
    await expect(glance(link.code)).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );

    await prisma.job.updateMany({
      data: { finishedAt: new Date(Date.now() - FAILURE_KEPT_MS - 1_000) },
    });
    renderer.print.mockRejectedValue(new RendererRefusal(400));
    expect(await glance(link.code)).toMatchObject({ ready: false });
    await work();
    // The renderer would refuse it again
    await expect(glance(link.code)).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
    const { value } = await prisma.usageCounter.findFirstOrThrow({
      where: { userId: owner },
    });
    expect(value).toBe(2);
  });
});
