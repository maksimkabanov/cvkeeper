import { randomUUID } from 'node:crypto';
import { ServiceUnavailableException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { PrismaModule } from '../src/prisma.module';
import { PrismaService } from '../src/prisma.service';
import {
  AWAY_MS,
  PageQueue,
  PAGES_AT_ONCE,
} from '../src/resume-links/page-queue';
import { PageTickets } from '../src/resume-links/page-tickets';

const PAST = new Date(Date.now() - 60_000);

/**
 * The line of readers against a real Postgres, with two modules that stand for
 * the two containers of a deploy. Deletes every ticket of the database.
 */
describe('the queue of shared pages (e2e)', () => {
  const userId = `e2e-pages-${process.pid}-${Date.now()}`;
  const createContainer = async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [PrismaModule],
      providers: [PageQueue, PageTickets],
    }).compile();
    await moduleRef.init();
    return moduleRef;
  };
  const containers: Awaited<ReturnType<typeof createContainer>>[] = [];
  let prisma: PrismaService;
  let linkId: string;

  const ticketFor = (page: string) => ({ id: randomUUID(), linkId, page });

  /** A reader who stays until the page is made, or leaves by `leave`. */
  const reader = (
    page: string,
    make: () => Promise<string>,
    { container = 0, ticket = ticketFor(page), waitMs = 10_000 } = {},
  ) => {
    const gone = new AbortController();
    const turn = containers[container].get(PageQueue).inTurn(ticket, make, {
      waitMs,
      awayMs: AWAY_MS,
      signal: gone.signal,
    });
    return { ticket, turn, leave: () => gone.abort() };
  };

  /** Takes all turns until `finish`. */
  const keepBusy = async () => {
    let finish = () => {};
    const finished = new Promise<void>((resolve) => (finish = resolve));
    const turns = Array.from({ length: PAGES_AT_ONCE }, (_, index) =>
      reader(`busy ${index}`, async () => {
        await finished;
        return 'busy';
      }),
    );
    await until(
      async () =>
        (await prisma.pageTicket.count({
          where: { lockedUntil: { not: null } },
        })) === PAGES_AT_ONCE,
    );
    return async () => {
      finish();
      await Promise.all(turns.map(({ turn }) => turn));
    };
  };

  const until = async (done: () => Promise<boolean>) => {
    const end = Date.now() + 10_000;
    while (!(await done())) {
      if (Date.now() > end) throw new Error('It took too long');
      await new Promise((resolve) => setTimeout(resolve, 10));
    }
  };

  const inLine = (id: string) =>
    until(async () => (await prisma.pageTicket.count({ where: { id } })) > 0);

  beforeAll(async () => {
    containers.push(await createContainer(), await createContainer());
    prisma = containers[0].get(PrismaService);
    await prisma.user.create({ data: { id: userId } });
    const link = await prisma.resumeLink.create({
      data: {
        code: userId,
        access: 'ANYONE',
        templateId: 'classic',
        createdBy: { connect: { id: userId } },
        profileData: {
          create: { title: 'CV', content: {}, createdById: userId },
        },
      },
    });
    linkId = link.id;
  });

  beforeEach(() => prisma.pageTicket.deleteMany());

  afterAll(async () => {
    await prisma.resumeLink.deleteMany({ where: { createdById: userId } });
    await prisma.profileData.deleteMany({ where: { createdById: userId } });
    await prisma.user.delete({ where: { id: userId } });
    await Promise.all(containers.map((each) => each.close()));
  });

  it('makes few pages at once in two containers and turns nobody away', async () => {
    let now = 0;
    let most = 0;
    let allStarted = () => {};
    const together = new Promise<void>((resolve) => (allStarted = resolve));
    const make = async () => {
      most = Math.max(most, ++now);
      // The first ones wait for each other, however slow the machine is
      if (now === PAGES_AT_ONCE) allStarted();
      await together;
      await new Promise((resolve) => setTimeout(resolve, 20));
      now -= 1;
      return 'made';
    };
    const turns = Array.from({ length: 40 }, (_, index) =>
      reader(`page ${index}`, make, { container: index % 2 }),
    );

    expect(await Promise.all(turns.map(({ turn }) => turn))).toEqual(
      turns.map(() => ({ made: 'made' })),
    );
    expect(most).toBe(PAGES_AT_ONCE);
    expect(await prisma.pageTicket.count()).toBe(0);
  }, 20_000);

  it('gives a reader who reloads the page the old place, in the other container too', async () => {
    const release = await keepBusy();
    const made: string[] = [];
    const make = (page: string) => () => {
      made.push(page);
      return Promise.resolve(page);
    };
    const first = reader('first', make('first'));
    await inLine(first.ticket.id);
    const second = reader('second', make('second'));
    await inLine(second.ticket.id);

    first.leave();
    await expect(first.turn).resolves.toBe('over');
    const again = reader('first', make('first'), {
      container: 1,
      ticket: first.ticket,
    });
    const tickets = containers[0].get(PageTickets);
    await expect(tickets.pagesAhead(first.ticket.id)).resolves.toBe(
      PAGES_AT_ONCE,
    );
    await expect(tickets.pagesAhead(second.ticket.id)).resolves.toBe(
      PAGES_AT_ONCE + 1,
    );

    await release();
    await Promise.all([again.turn, second.turn]);
    expect(made.sort()).toEqual(['first', 'second']);
  }, 20_000);

  it('does not wait for a reader who is away and forgets one who stays away', async () => {
    const release = await keepBusy();
    const make = jest.fn(() => Promise.resolve('made'));
    const gone = reader('gone', make);
    await inLine(gone.ticket.id);
    gone.leave();
    await gone.turn;

    const next = reader('next', () => Promise.resolve('next'));
    await release();
    await expect(next.turn).resolves.toEqual({ made: 'next' });
    expect(make).not.toHaveBeenCalled();

    // As if the time to come back had passed
    await prisma.pageTicket.update({
      where: { id: gone.ticket.id },
      data: { keptUntil: PAST },
    });
    await reader('last', () => Promise.resolve('last')).turn;
    expect(await prisma.pageTicket.count()).toBe(0);
  }, 20_000);

  it('forgets a place whose time ends in the very moment another reader comes', async () => {
    const now = new Date();
    const gone = ticketFor('gone');
    await prisma.pageTicket.create({
      data: { ...gone, request: 'r', createdAt: now, keptUntil: now },
    });
    jest.useFakeTimers({ now, doNotFake: ['nextTick', 'setImmediate'] });
    try {
      await containers[0].get(PageTickets).enter(ticketFor('next'), 'r', 1_000);
    } finally {
      jest.useRealTimers();
    }
    expect(await prisma.pageTicket.count({ where: { id: gone.id } })).toBe(0);
  });

  it('makes a page once for two readers and tells the second to look', async () => {
    let finish = () => {};
    const finished = new Promise<void>((resolve) => (finish = resolve));
    const make = jest.fn(() => finished.then(() => 'made'));
    const first = reader('same', make);
    await until(() => Promise.resolve(make.mock.calls.length > 0));
    const second = reader('same', make);
    await inLine(second.ticket.id);

    finish();
    await expect(first.turn).resolves.toEqual({ made: 'made' });
    await expect(second.turn).resolves.toBe('look');
    expect(make).toHaveBeenCalledTimes(1);
  });

  it('frees the turns of a container that died', async () => {
    await prisma.pageTicket.createMany({
      data: Array.from({ length: PAGES_AT_ONCE }, (_, index) => ({
        ...ticketFor(`dead ${index}`),
        request: 'dead',
        createdAt: PAST,
        keptUntil: PAST,
        lockedUntil: PAST,
      })),
    });
    const { turn } = reader('next', () => Promise.resolve('next'));
    await expect(turn).resolves.toEqual({ made: 'next' });
  });

  it('keeps the turn of a reader whose old request ends late', async () => {
    const tickets = containers[0].get(PageTickets);
    const ticket = ticketFor('page');
    await tickets.enter(ticket, 'old', AWAY_MS);
    await tickets.enter(ticket, 'new', AWAY_MS);
    await expect(tickets.claim([ticket.id], 1)).resolves.toBe(ticket.id);

    await tickets.leave(ticket.id, 'old', 0);
    const other = ticketFor('other');
    await tickets.enter(other, 'other', AWAY_MS);
    await expect(tickets.claim([other.id], 1)).resolves.toBeUndefined();
    await expect(tickets.missing([ticket.id])).resolves.toEqual([]);
  });

  it('leaves no places behind when a page cannot be made', async () => {
    let fail = () => {};
    const failed = new Promise<string>((_, reject) => {
      fail = () => reject(new ServiceUnavailableException());
    });
    const make = jest.fn(() => failed);
    const options = { waitMs: 10_000, awayMs: 0 };
    const signal = new AbortController().signal;
    const queue = containers[0].get(PageQueue);
    const ask = () =>
      queue.inTurn(ticketFor('broken'), make, { ...options, signal });
    const first = ask();
    await until(() => Promise.resolve(make.mock.calls.length > 0));
    const second = ask();
    await until(async () => (await prisma.pageTicket.count()) === 2);

    fail();
    const turns = await Promise.allSettled([first, second]);
    expect(turns.map(({ status }) => status)).toEqual(['rejected', 'rejected']);
    expect(make).toHaveBeenCalledTimes(1);
    // The second one may just have got the turn, which is given back a moment later
    await until(async () => {
      await reader('next', () => Promise.resolve('next')).turn;
      return (await prisma.pageTicket.count()) === 0;
    });
  });

  it('tells a waiting reader when the link is closed', async () => {
    const release = await keepBusy();
    const { ticket, turn } = reader('page', () => Promise.resolve('page'));
    await inLine(ticket.id);
    // What the database does with the tickets of a deleted link
    await prisma.pageTicket.delete({ where: { id: ticket.id } });

    await expect(turn).resolves.toBe('look');
    await release();
  });

  it('has no place for a link that is gone', async () => {
    const ticket = { ...ticketFor('page'), linkId: 'closed' };
    const { turn } = reader('page', () => Promise.resolve('page'), { ticket });
    await expect(turn).resolves.toBe('look');
  });
});
