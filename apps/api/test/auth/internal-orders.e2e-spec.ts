import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';

import { AppModule } from '../../src/app.module';
import { AccountDeliveryService } from '../../src/auth/account/account-delivery.service';
import { configureApp } from '../../src/configure-app';
import { PrismaService } from '../../src/prisma.service';

const RUN = `e2e-orders-${process.pid}-${Date.now()}`;

/** Accounts give orders to the rest of the api, which is the same process. */
describe('orders between accounts and the rest of the api (e2e)', () => {
  const outside = new PrismaService();
  let app: NestExpressApplication;

  const order = async (userId: string) => {
    await outside.user.create({ data: { id: userId } });
    await outside.accountDeletion.create({ data: { userId } });
  };
  /** Whether the data of the user goes and the order with it, soon. */
  const isCarriedOut = async (userId: string) => {
    for (let i = 0; i < 100; i++) {
      const [left, user] = await Promise.all([
        outside.accountDeletion.count({ where: { userId } }),
        outside.user.findUnique({ where: { id: userId } }),
      ]);
      if (left === 0 && user?.deletedAt) return true;
      await new Promise((resolve) => setTimeout(resolve, 20));
    }
    return false;
  };

  afterAll(async () => {
    const startsWith = RUN;
    await outside.accountDeletion.deleteMany({
      where: { userId: { startsWith } },
    });
    await outside.user.deleteMany({ where: { id: { startsWith } } });
    await outside.$disconnect();
  });

  it('are carried out before the public port opens and after it closes', async () => {
    await order(`${RUN}-start`);
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = configureApp(
      moduleRef.createNestApplication<NestExpressApplication>(),
    );
    try {
      await app.init();
      expect(await isCarriedOut(`${RUN}-start`)).toBe(true);

      await app.listen(0);
      await new Promise((resolve) => app.getHttpServer().close(resolve));
      await order(`${RUN}-stop`);
      await app.get(AccountDeliveryService).deliver(`${RUN}-stop`);
      expect(await isCarriedOut(`${RUN}-stop`)).toBe(true);
    } finally {
      await app.close().catch(() => undefined);
    }
  });
});
