import { Test } from '@nestjs/testing';
import { PrismaModule } from '../src/prisma.module';
import { PrismaService } from '../src/prisma.service';
import { SiteCountsService } from '../src/site-counts/site-counts.service';

/** Against a real Postgres. Deletes the counts of a day long before the product. */
describe('counts of the site (e2e)', () => {
  const day = new Date('2001-01-01');
  let prisma: PrismaService;
  let counts: SiteCountsService;
  let close: () => Promise<void>;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [PrismaModule],
      providers: [SiteCountsService],
    }).compile();
    await moduleRef.init();
    prisma = moduleRef.get(PrismaService);
    counts = moduleRef.get(SiteCountsService);
    close = () => moduleRef.close();
    await prisma.siteCount.deleteMany({ where: { day } });
  });

  afterAll(async () => {
    jest.useRealTimers();
    await prisma.siteCount.deleteMany({ where: { day } });
    await close();
  });

  it('loses none of the first visits of a day that come at once', async () => {
    jest.useFakeTimers({
      now: new Date('2001-01-01T12:00:00Z'),
      doNotFake: ['nextTick', 'setImmediate', 'setTimeout', 'clearTimeout'],
    });
    await Promise.all(
      Array.from({ length: 20 }, () => counts.add('visit', 'linkedin')),
    );

    expect(await prisma.siteCount.findMany({ where: { day } })).toEqual([
      { day, event: 'visit', source: 'linkedin', count: 20 },
    ]);
  });
});
