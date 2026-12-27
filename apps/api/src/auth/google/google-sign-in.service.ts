import { Injectable } from '@nestjs/common';

import { PrismaService } from '../../prisma.service';
import { storableText } from '../../storable-text';
import { NAME_MAX_LENGTH } from '../dto/auth.dto';
import { normalizeEmail } from '../email';
import { TokenService } from '../tokens/token.service';
import type { AuthSession } from '../types';
import {
  activeOrNull,
  type ActiveUser,
  asActive,
  inheritedByEmail,
  isDuplicate,
  lockActiveUser,
} from '../users';
import type { GoogleIdentity } from './google.client';
import { GoogleProblem } from './google-problem';

/** Finds, connects or makes the account of who Google says has come. */
@Injectable()
export class GoogleSignInService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tokens: TokenService,
  ) {}

  async signIn(
    identity: GoogleIdentity,
    persistent: boolean,
  ): Promise<AuthSession> {
    const user = await this.accountOf(identity).catch((error: unknown) => {
      // Another request made or connected the account at the same moment: now it is found
      if (isDuplicate(error)) return this.accountOf(identity);
      throw error;
    });
    return this.tokens.createSession(user, persistent);
  }

  /**
   * Whoever came once is known by `sub`, whatever their email is by now, here or
   * at Google. The first time the email decides: its account is connected, or a
   * new one made.
   */
  private async accountOf(identity: GoogleIdentity): Promise<ActiveUser> {
    const { sub } = identity;
    const row = await this.prisma.account.findUnique({
      where: { googleSub: sub },
    });
    const known = activeOrNull(row);
    if (known) return known;
    if (row) {
      // Deleted by the release before this column, which left it there
      await this.prisma.account.update({
        where: { id: row.id },
        data: { googleSub: null },
      });
    }

    if (!identity.email || !identity.ownsMailbox) {
      throw new GoogleProblem('email');
    }
    const email = normalizeEmail(identity.email);
    const found = await this.prisma.account.findUnique({ where: { email } });
    return found
      ? this.connect(found.id, email, identity)
      : this.create(email, identity);
  }

  private async create(
    email: string,
    identity: GoogleIdentity,
  ): Promise<ActiveUser> {
    return asActive(
      await this.prisma.account.create({
        data: {
          email,
          emailVerified: new Date(),
          name: nameOf(identity, email),
          googleSub: identity.sub,
          ...(await inheritedByEmail(this.prisma, email)),
        },
      }),
    );
  }

  private connect(
    id: string,
    email: string,
    identity: GoogleIdentity,
  ): Promise<ActiveUser> {
    const { sub } = identity;
    return this.prisma.$transaction(async (tx) => {
      const user = await lockActiveUser(tx, id);
      // Deleted or moved to another email since it was found
      if (user?.email !== email) throw new GoogleProblem('failed');
      // The company chose the email and gave the account to its employee
      if (user.companyId) throw new GoogleProblem('company');
      if (user.googleSub === sub) return user;
      // A mailbox that passed to another person, whose account this is not
      if (user.googleSub) throw new GoogleProblem('other');
      if (user.emailVerified) {
        return asActive(
          await tx.account.update({ where: { id }, data: { googleSub: sub } }),
        );
      }

      // Nobody has proved that the email is theirs: whoever signed up with it
      // may have waited for its owner to come, so nothing of theirs stays
      const now = new Date();
      await tx.refreshToken.updateMany({
        where: { userId: id, revokedAt: null },
        data: { revokedAt: now },
      });
      await tx.emailCode.updateMany({
        where: { userId: id, consumedAt: null },
        data: { consumedAt: now },
      });
      return asActive(
        await tx.account.update({
          where: { id },
          data: {
            googleSub: sub,
            emailVerified: now,
            passwordHash: null,
            name: nameOf(identity, email),
          },
        }),
      );
    });
  }
}

/** Not every account of Google has a name. */
const nameOf = ({ name }: GoogleIdentity, email: string): string =>
  storableText((name ?? '').trim().slice(0, NAME_MAX_LENGTH)) ||
  email.split('@')[0].slice(0, NAME_MAX_LENGTH);
