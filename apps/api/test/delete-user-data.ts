import type { INestApplicationContext } from '@nestjs/common';

import { PrismaService } from '../src/prisma.service';
import { UsersService } from '../src/users/users.service';

/** Deletes the data of a user in a transaction of its own, as if with the account. */
export const deleteUserData = (
  app: INestApplicationContext,
  userId: string,
): Promise<void> =>
  app
    .get(PrismaService)
    .$transaction((tx) => app.get(UsersService).deleteUserData(tx, userId), {
      timeout: 30_000,
    });
