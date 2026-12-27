import * as bcrypt from 'bcrypt';

import { PrismaService } from '../../src/prisma.service';
import { PASSWORD, useAuthApp } from './auth-app';

const EMAIL = `e2e-shutdown-${process.pid}-${Date.now()}@example.com`;

describe('stopping auth on a deploy (e2e)', () => {
  /** Outlives the service, whose own connection closes. */
  const outside = new PrismaService();
  const { post, app } = useAuthApp({
    override: (builder) =>
      builder.overrideProvider(PrismaService).useClass(PrismaService),
  });

  afterAll(async () => {
    const { id } = await outside.account.delete({ where: { email: EMAIL } });
    await outside.refreshToken.deleteMany({ where: { userId: id } });
    await outside.$disconnect();
  });

  /** Until a request waits for a lock another transaction holds. */
  const someoneWaits = async () => {
    for (let i = 0; i < 400; i++) {
      const [{ waiting }] = await outside.$queryRaw<{ waiting: number }[]>`
        SELECT count(*)::int AS waiting FROM pg_stat_activity
        WHERE datname = current_database() AND wait_event_type = 'Lock'`;
      if (waiting > 0) return;
      await new Promise((resolve) => setTimeout(resolve, 10));
    }
    throw new Error('The request does not wait');
  };

  it('finishes a sign-in that is under way', async () => {
    const { id } = await outside.account.create({
      data: {
        email: EMAIL,
        name: 'e2e',
        passwordHash: await bcrypt.hash(PASSWORD, 4),
        emailVerified: new Date(),
      },
    });

    let closed: Promise<void> | undefined;
    const signIn = await outside.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT 1 FROM "Account" WHERE "id" = ${id} FOR UPDATE`;
      const request = post('login', { email: EMAIL, password: PASSWORD });
      const answer = request.then((response) => response);
      await someoneWaits();
      closed = app().close();
      // Time for the hooks that run before the open requests end
      await new Promise((resolve) => setTimeout(resolve, 200));
      return { answer };
    });

    expect((await signIn.answer).status).toBe(200);
    await closed;
  });
});
