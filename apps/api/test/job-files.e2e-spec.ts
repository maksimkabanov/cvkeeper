import { randomBytes } from 'node:crypto';
import { Test } from '@nestjs/testing';
import { EntitlementsModule } from '../src/entitlements/entitlements.module';
import type { Prisma } from '../src/generated/client';
import {
  JUST_USED_SECONDS,
  makeRoom,
  OWNER_FILES_MAX_BYTES,
} from '../src/jobs/job-files';
import { PrismaModule } from '../src/prisma.module';
import { PrismaService } from '../src/prisma.service';
import { PrintQueue } from '../src/prints/print-queue';
import { UsersModule } from '../src/users/users.module';

const FILE = 10_000;
const LIMITS = { owner: 5 * FILE, all: 8 * FILE };
const ago = (seconds: number) => new Date(Date.now() - seconds * 1000);
/** Random, as Postgres would compress anything else. */
const file = (size = FILE) => new Uint8Array(randomBytes(size));

/**
 * The room for files against a real Postgres, with two connections pools that
 * stand for the two containers of a deploy. Deletes every job of the database.
 */
describe('the room for files of jobs (e2e)', () => {
  const createContainer = async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [PrismaModule, EntitlementsModule, UsersModule],
      providers: [PrintQueue],
    }).compile();
    await moduleRef.init();
    return moduleRef;
  };
  const containers: Awaited<ReturnType<typeof createContainer>>[] = [];
  let prisma: PrismaService;
  let names = 0;

  const newOwner = async () => {
    const id = `e2e-files-${process.pid}-${Date.now()}-${++names}`;
    await prisma.user.create({ data: { id } });
    return id;
  };
  /** A job with a PDF that was made `madeAgo` seconds ago. */
  const store = async (
    createdById: string,
    id: string,
    madeAgo: number,
    data: Partial<Prisma.JobUncheckedCreateInput> = {},
  ) => {
    await prisma.job.create({
      data: {
        id,
        type: 'PRINT',
        status: 'DONE',
        fileName: '',
        pdf: file(),
        result: { disposition: 'attachment' },
        usePeriodStart: new Date(),
        finishedAt: ago(madeAgo),
        createdById,
        ...data,
      },
    });
  };
  const left = async () =>
    (await prisma.job.findMany({ select: { id: true } }))
      .map(({ id }) => id)
      .sort();

  beforeEach(async () => {
    containers.push(await createContainer(), await createContainer());
    prisma = containers[0].get(PrismaService);
    await prisma.job.deleteMany();
  });

  afterEach(async () => {
    await prisma.job.deleteMany();
    await Promise.all(containers.splice(0).map((each) => each.close()));
  });

  it('does not take files for the company as those of who sent them', async () => {
    const manager = await newOwner();
    await prisma.organization.create({
      data: { id: manager, name: 'Acme', limitsId: manager },
    });
    await store(manager, 'printed', 3600);
    await store(manager, 'sent', 0, {
      type: 'PARSE',
      status: 'QUEUED',
      organizationId: manager,
      pdf: null,
      file: file(5 * FILE),
      finishedAt: null,
    });

    await makeRoom(prisma, manager, FILE, LIMITS);

    expect(await left()).toEqual(['printed', 'sent']);
  });

  it('deletes nothing while the new file fits', async () => {
    const owner = await newOwner();
    for (const id of ['a', 'b', 'c']) await store(owner, id, 3000);

    await makeRoom(prisma, owner, FILE, LIMITS);

    expect(await left()).toEqual(['a', 'b', 'c']);
  });

  it('deletes as few as it must, those not used for the longest time first', async () => {
    const owner = await newOwner();
    await store(owner, 'oldest-but-used', 3000, { usedAt: ago(1000) });
    await store(owner, 'old', 2500);
    await store(owner, 'middle', 2000);
    await store(owner, 'new', 1500);
    await store(owner, 'newest', 1400);

    await makeRoom(prisma, owner, 2 * FILE, LIMITS);

    expect(await left()).toEqual(['new', 'newest', 'oldest-but-used']);
  });

  it('deletes the PDFs of a user before those of the readers', async () => {
    const owner = await newOwner();
    await store(owner, 'for-readers', 5000, { type: 'SHARED_PRINT' });
    await store(owner, 'old', 4000);
    await store(owner, 'new', 3000);
    await makeRoom(prisma, owner, FILE, { owner: 2 * FILE, all: 8 * FILE });
    expect(await left()).toEqual(['for-readers']);
  });

  it('takes the room of an owner from their own files, then of all from anybody', async () => {
    const [heavy, other] = [await newOwner(), await newOwner()];
    await store(other, 'other-1', 3000);
    await store(other, 'other-2', 2900);
    for (const id of ['h1', 'h2', 'h3', 'h4', 'h5']) {
      await store(heavy, id, 2000 - Number(id[1]));
    }

    await makeRoom(prisma, heavy, FILE, LIMITS);
    expect(await left()).toEqual([
      'h2',
      'h3',
      'h4',
      'h5',
      'other-1',
      'other-2',
    ]);

    await makeRoom(prisma, await newOwner(), 3 * FILE, LIMITS);
    expect(await left()).toEqual(['h2', 'h3', 'h4', 'h5', 'other-2']);
  });

  it('never deletes an upload, work that is not over or a PDF somebody is fetching', async () => {
    const owner = await newOwner();
    const upload = { type: 'PARSE', pdf: null, file: file() } as const;
    await store(owner, 'waiting-upload', 3000, { ...upload, status: 'QUEUED' });
    await store(owner, 'read-upload', 3000, { type: 'PARSE', pdf: null });
    await store(owner, 'tailored', 3000, { type: 'TAILOR', pdf: null });
    await store(owner, 'waiting', 3000, { status: 'QUEUED', finishedAt: null });
    await store(owner, 'running', 3000, {
      status: 'RUNNING',
      finishedAt: null,
    });
    await store(owner, 'just-made', JUST_USED_SECONDS - 60);
    await store(owner, 'just-used', 3000, { usedAt: ago(60) });
    const kept = await left();
    await store(owner, 'unused', JUST_USED_SECONDS + 60);

    await makeRoom(prisma, owner, 100 * FILE, LIMITS);

    expect(await left()).toEqual(kept);
  });

  it('makes room in two containers at once', async () => {
    const owner = await newOwner();
    for (let round = 0; round < 10; round += 1) {
      const ids = Array.from({ length: 8 }, (_, index) => `${round}-${index}`);
      for (const [index, id] of ids.entries()) {
        await store(owner, id, 3000 - index);
      }

      await Promise.all(
        [0, 1, 0, 1].map((container) =>
          makeRoom(containers[container].get(PrismaService), owner, 0, LIMITS),
        ),
      );
      // One more, as each may have left out what another was deleting
      await makeRoom(prisma, owner, 0, LIMITS);

      expect((await left()).length).toBeLessThanOrEqual(5);
      expect(await left()).toContain(`${round}-7`);
      await prisma.job.deleteMany();
    }
  });

  it('makes room when a print is stored, and keeps one that is asked for', async () => {
    const owner = await newOwner();
    const queue = containers[0].get(PrintQueue);
    const half = file(OWNER_FILES_MAX_BYTES / 2);
    await store(owner, 'asked-for', 3000, { pdf: half });
    await store(owner, 'forgotten', 2000, { pdf: half });
    await queue.add({ userId: owner, limitsId: owner }, {});
    const run = (await queue.claim())!;

    // The tab tells that the PDF is there, then fetches it
    expect(await queue.find(owner, 'asked-for')).toMatchObject({
      status: 'DONE',
    });
    await queue.succeed(run, {
      pdf: Buffer.from(file()),
      disposition: 'attachment',
    });

    expect(await left()).toEqual(['asked-for', run.id].sort());
    expect(await queue.pdf(owner, 'asked-for')).toBeDefined();
    expect(await queue.find(owner, 'forgotten')).toBeUndefined();
  }, 30_000);
});
