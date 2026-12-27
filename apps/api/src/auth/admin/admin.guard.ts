import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';

import { Role } from '../../generated/client';
import { PrismaService } from '../../prisma.service';
import { findActiveUser } from '../users';

/**
 * Lets through only an admin. Goes after `CommonJwtAuthGuard` and reads the
 * role from the database, not the token, so taking it away works at once.
 */
@Injectable()
export class AdminGuard implements CanActivate {
  constructor(private readonly prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const { user } = context
      .switchToHttp()
      .getRequest<{ user?: { userId?: string } }>();
    const account = user?.userId
      ? await findActiveUser(this.prisma, user.userId)
      : null;
    if (account?.role !== Role.ADMIN) throw new ForbiddenException();
    return true;
  }
}
