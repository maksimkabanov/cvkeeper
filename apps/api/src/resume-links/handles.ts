import { Injectable } from '@nestjs/common';
import { addressName } from '@repo/same-person';
import { ProfileAccess } from '../access/profile-access';
import { isRetiredHandle } from '../auth';
import type { Prisma } from '../generated/client';
import { PrismaService } from '../prisma.service';
import { UsersService } from '../users/users.service';

type Owner = { userId: string } | { organizationId: string };

/** For a name no letter of which can be in an address. */
const NAMELESS = 'resume';

/**
 * The first part of the address of a named link: the name of the user, or of
 * the company, whose managers answer for its links together. Made when it is
 * first needed, so accounts older than it have one too.
 */
@Injectable()
export class Handles {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: ProfileAccess,
    private readonly users: UsersService,
  ) {}

  /** null for an employee, who makes no links. */
  async of(userId: string): Promise<string | null> {
    const scope = await this.access.editable(userId);
    if ('createdById' in scope && scope.createdById !== userId) return null;
    const owner: Owner =
      'organizationId' in scope
        ? { organizationId: scope.organizationId }
        : { userId };
    const known = await this.prisma.handle.findFirst({ where: owner });
    if (known) return known.name;
    return this.prisma.$transaction(async (tx) => {
      // A deleted user must get none
      await this.users.lockActive(tx, userId);
      return make(tx, owner);
    });
  }
}

async function make(
  tx: Prisma.TransactionClient,
  owner: Owner,
): Promise<string> {
  const base = addressName(await nameOf(tx, owner)) || NAMELESS;
  for (let number = 1; ; number += 1) {
    const name = number === 1 ? base : `${base}-${number}`;
    if (await isRetiredHandle(tx, name)) continue;
    // Waits for another who takes the name now, and fails nothing
    const { count } = await tx.handle.createMany({
      data: { name, ...owner },
      skipDuplicates: true,
    });
    if (count > 0) return name;
    // Another tab or manager was faster
    const made = await tx.handle.findFirst({ where: owner });
    if (made) return made.name;
  }
}

async function nameOf(
  tx: Prisma.TransactionClient,
  owner: Owner,
): Promise<string> {
  const named =
    'userId' in owner
      ? await tx.account.findUnique({
          where: { id: owner.userId },
          select: { name: true },
        })
      : await tx.organization.findUnique({
          where: { id: owner.organizationId },
          select: { name: true },
        });
  return named?.name ?? '';
}
