import {
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';

import { PrismaService } from '../prisma.service';
import { AccountDeliveryService } from './account-delivery.service';

@Injectable()
export class AccountService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly delivery: AccountDeliveryService,
  ) {}

  /**
   * Deletes the user with their tokens and codes, and leaves a note to delete
   * their data in the api in the same transaction: the two databases share
   * none, so the api is asked afterwards, until it confirms.
   */
  async deleteAccount(userId: string, password: string): Promise<void> {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      // The access token outlived an account deleted on another device
      throw new UnauthorizedException('User not found');
    }
    // 403, not 401: a client takes 401 for an expired access token
    if (
      !user.passwordHash ||
      !(await bcrypt.compare(password, user.passwordHash))
    ) {
      throw new ForbiddenException('Wrong password');
    }

    // deleteMany and upsert: a parallel request may have deleted them already
    await this.prisma.$transaction([
      this.prisma.accountDeletion.upsert({
        where: { userId },
        create: { userId },
        update: {},
      }),
      this.prisma.refreshToken.deleteMany({ where: { userId } }),
      this.prisma.emailCode.deleteMany({ where: { userId } }),
      this.prisma.user.deleteMany({ where: { id: userId } }),
    ]);

    // Not awaited: the account is gone whether or not the api answers now
    void this.delivery.deliver(userId);
  }
}
