import { Logger } from '@nestjs/common';
import type { PrismaService } from '../prisma.service';
import { makeRoom } from './job-files';

/** What it deletes is in test/job-files.e2e-spec.ts. */
describe('makeRoom', () => {
  it('lets the file be stored when the old ones cannot be deleted', async () => {
    const log = jest.spyOn(Logger.prototype, 'error').mockImplementation();
    const prisma = {
      $executeRaw: () => Promise.reject(new Error('timeout')),
    } as unknown as PrismaService;

    await expect(makeRoom(prisma, 'user-1', 10)).resolves.toBeUndefined();

    expect(log).toHaveBeenCalledTimes(1);
    log.mockRestore();
  });
});
