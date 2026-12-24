import { Test } from '@nestjs/testing';
import { PrismaModule } from '../src/prisma.module';
import { PrismaService } from '../src/prisma.service';
import { ProductStepsService } from '../src/product-steps/product-steps.service';

/** The queries behind the steps against a real Postgres. */
describe('steps of accounts (e2e)', () => {
  const RUN = `e2e-steps-${process.pid}-${Date.now()}`;
  const id = (name: string) => `${RUN}-${name}`;
  const users = ['tried', 'gave-back', 'nothing'].map(id);
  const periodStart = new Date();
  let prisma: PrismaService;
  let steps: ProductStepsService;
  let close: () => Promise<void>;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [PrismaModule],
      providers: [ProductStepsService],
    }).compile();
    await moduleRef.init();
    prisma = moduleRef.get(PrismaService);
    steps = moduleRef.get(ProductStepsService);
    close = () => moduleRef.close();
    await prisma.user.createMany({ data: users.map((each) => ({ id: each })) });
  });

  afterAll(async () => {
    await prisma.profileData.deleteMany({
      where: { createdById: { in: users } },
    });
    await prisma.usageCounter.deleteMany({ where: { userId: { in: users } } });
    await prisma.user.deleteMany({ where: { id: { in: users } } });
    await close();
  });

  it('counts an account once for a step, and no use that was given back', async () => {
    await prisma.profileData.createMany({
      data: ['one', 'two'].map((title) => ({
        title,
        content: {},
        createdById: id('tried'),
      })),
    });
    await prisma.usageCounter.createMany({
      data: [
        { userId: id('tried'), metric: 'prints', periodStart, value: 2 },
        { userId: id('tried'), metric: 'parses', periodStart, value: 1 },
        { userId: id('gave-back'), metric: 'prints', periodStart, value: 0 },
        { userId: id('gave-back'), metric: 'aiActions', periodStart, value: 1 },
      ],
    });

    const answer = await steps.ofAccounts(
      users.map((each) => ({
        group: 'a',
        id: each,
        limitsId: each,
        // Less than a week before everything above
        createdAt: new Date(periodStart.getTime() - 60_000),
        returned: false,
      })),
    );
    expect(answer).toEqual([
      { group: 'a', profiles: 1, imports: 1, prints: 1, returned: 0 },
    ]);
  });
});
