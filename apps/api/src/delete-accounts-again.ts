import 'dotenv/config';

import { text } from 'node:stream/consumers';
import { Module } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';

import {
  AccountErasure,
  ERASURE_TIMEOUT_MS,
} from './auth/account/account-erasure.service';
import { lockActiveUser } from './auth/users';
import { PrismaModule } from './prisma.module';
import { PrismaService } from './prisma.service';
import { UsersService } from './users/users.service';

@Module({
  imports: [PrismaModule],
  providers: [UsersService, AccountErasure],
})
class DeletionModule {}

/**
 * Deletes accounts that a restored dump has brought back, with all their data
 * (`deploy/README.md`, Restore a dump). Safe to repeat.
 */
export async function deleteAccountsAgain(ids: string[]): Promise<void> {
  const app = await NestFactory.createApplicationContext(DeletionModule, {
    logger: ['error', 'warn'],
  });
  try {
    const erasure = app.get(AccountErasure);
    const users = app.get(UsersService);
    for (const id of ids) {
      await app.get(PrismaService).$transaction(
        async (tx) => {
          const account = await lockActiveUser(tx, id);
          if (account) {
            await erasure.erase(tx, account, { keepHash: false });
          } else {
            // The account is marked deleted or not there, but data may be left
            await users.deleteUserData(tx, id);
          }
        },
        { timeout: ERASURE_TIMEOUT_MS },
      );
    }
  } finally {
    await app.close();
  }
}

/** `node dist/delete-accounts-again.js < ids.txt`, with one id on each line. */
async function run(): Promise<void> {
  const ids = (await text(process.stdin)).split(/\s+/).filter(Boolean);
  await deleteAccountsAgain(ids);
  console.log(`Deleted again: ${ids.length}`);
}

if (require.main === module) {
  run().catch((error: unknown) => {
    console.error(error);
    process.exit(1);
  });
}
