import { createHash, randomBytes } from 'node:crypto';
import {
  ConflictException,
  GoneException,
  HttpException,
  HttpStatus,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import {
  COMPANY_ACCOUNT_AUDIENCE,
  type CompanyAccountClaims,
} from '@repo/common-auth';
import { reportError } from '@repo/error-reporting';
import * as bcrypt from 'bcrypt';

import { hashEmail } from '../email-hash';
import {
  CompanyInvitation,
  Prisma,
  type Account,
} from '../../generated/client';
import { ApiAnswerError, InternalApiService } from '../internal-api.service';
import {
  LimitReachedException,
  ServiceLimitReachedException,
} from '../limit-reached';
import { CodeMailService } from '../mail/code-mail.service';
import type { MailLanguage } from '../mail/mail-language';
import { PrismaService } from '../../prisma.service';
import { TokenService } from '../tokens/token.service';
import type { AuthSession } from '../types';
import {
  type ActiveUser,
  asActive,
  isDuplicate,
  limitsIdOf,
  lockActiveUser,
} from '../users';
import { forgottenInvitation, openInvitation } from './company-account';
import { askInvited, stopInApi } from './company-api';
import {
  AcceptCompanyInvitationDto,
  CompanyInvitationDto,
  CompanyInvitationRefusedDto,
  SendCompanyInvitationDto,
} from './company-invitations.dto';
import { type CompanyTurn, CompanyTurnsService } from './company-turns.service';

const MINUTE_MS = 60 * 1000;
const DAY_MS = 24 * 60 * MINUTE_MS;
/** The email and the privacy policy name it. */
export const INVITATION_TTL_MS = 7 * DAY_MS;
/** Anyone can make a company, so these keep it from sending mail to the world. */
export const INVITATIONS_A_DAY = 50;
export const INVITATIONS_TO_EMAIL_A_DAY = 3;
export const INVITATIONS_OF_ALL_A_DAY = 500;

const UNDO_TRIES = 10;
const UNDO_PAUSE_MS = 30 * 1000;

/**
 * Invitations to an account that belongs to a company. An account exists here
 * and in `api`, which share no transaction: `api` connects it with the employee
 * first, and only then is it made here, so a failure never leaves an account
 * that holds the email. Its id is that of the employee, for the next try to go
 * on with the same one. All of it goes through `CompanyTurnsService`.
 */
@Injectable()
export class CompanyInvitationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly api: InternalApiService,
    private readonly mail: CodeMailService,
    private readonly tokens: TokenService,
    private readonly turns: CompanyTurnsService,
  ) {}

  /** Sends a new link; the last one of the employee stops working. */
  async send(
    ownerId: string,
    { employeeId, email }: SendCompanyInvitationDto,
    language: MailLanguage,
  ): Promise<void> {
    const { organizationId, companyName, fullName } = await askInvited(
      this.api,
      ownerId,
      employeeId,
    );
    const code = randomBytes(24).toString('base64url');
    const taken = await this.turns.take(
      ownerId,
      async ({ tx, owner, company }) => {
        // The access token may outlive an account deleted on another device
        if (!owner) throw new UnauthorizedException('User not found');
        if (!company) {
          await tx.company.create({ data: { id: organizationId, ownerId } });
        }
        const now = new Date();
        const limits = {
          limitsId: limitsIdOf(owner),
          emailHash: hashEmail(email),
        };
        await assertWithinLimits(tx, limits);
        const last = await tx.companyInvitation.count({
          where: {
            employeeId,
            // Not those refused below: the owner corrects the email at once
            email: { not: '' },
            createdAt: { gt: new Date(now.getTime() - MINUTE_MS) },
          },
        });
        if (last) {
          throw new HttpException(
            'Invited less than a minute ago',
            HttpStatus.TOO_MANY_REQUESTS,
          );
        }
        const row = {
          ...limits,
          codeHash: hashOf(code),
          companyId: organizationId,
          employeeId,
          expiresAt: new Date(now.getTime() + INVITATION_TTL_MS),
        };
        try {
          await assertCanJoin(tx, { employeeId, email });
        } catch (error) {
          if (!(error instanceof EmailTakenException)) throw error;
          // Counted too, or a company could ask of any number of emails whether they have an account
          await tx.companyInvitation.create({
            data: { ...row, ...forgottenInvitation() },
          });
          return error;
        }
        await tx.companyInvitation.updateMany({
          where: { employeeId, ...openInvitation() },
          data: { revokedAt: now },
        });
        await tx.companyInvitation.create({
          data: { ...row, companyName, name: fullName, email },
        });
        return undefined;
      },
    );
    if (taken) throw taken;
    this.mail.sendCompanyInvitation(email, code, language);
  }

  /** The link of the employee stops working. Safe to repeat. */
  async cancel(ownerId: string, employeeId: string): Promise<void> {
    if (!(await this.prisma.company.count({ where: { ownerId } }))) return;
    // Whoever is accepting it now is let in first, and then seen in the list
    await this.turns.take(ownerId, async ({ tx, company }) => {
      if (!company) return;
      await tx.companyInvitation.updateMany({
        where: { companyId: company.id, employeeId, ...openInvitation() },
        data: { revokedAt: new Date() },
      });
    });
  }

  /** What the link offers, to anyone who has it. */
  async find(code: string): Promise<CompanyInvitationDto> {
    const { companyName, name, email, expiresAt, employeeId } = await this.open(
      this.prisma,
      code,
    );
    const account = await this.prisma.account.count({ where: { employeeId } });
    return { companyName, name, email, expiresAt, returning: account > 0 };
  }

  /** Makes the account, or lets the stopped one in again, and signs in to it. */
  async accept({
    code,
    password,
    rememberMe = false,
  }: AcceptCompanyInvitationDto): Promise<AuthSession> {
    const { companyId, employeeId } = await this.open(this.prisma, code);
    const company = await this.prisma.company.findUnique({
      where: { id: companyId },
    });
    if (!company) throw closed();
    const { ownerId } = company;
    const passwordHash = await bcrypt.hash(password, 10);
    /** The account `api` was asked to connect. */
    let userId: string | undefined;
    try {
      const user = await this.turns.take(ownerId, (turn) =>
        this.join(turn, code, passwordHash, (id) => (userId = id)),
      );
      return await this.tokens.createSession(user, rememberMe);
    } catch (error) {
      if (userId) {
        await this.undo(ownerId, userId, {
          organizationId: companyId,
          employeeId,
        });
      }
      // Somebody signed up with the email at the same moment
      throw isDuplicate(error) ? new EmailTakenException() : error;
    }
  }

  /** `onConnect` gets the id of the account before `api` hears of it. */
  private async join(
    { tx, owner, company }: CompanyTurn,
    code: string,
    passwordHash: string,
    onConnect: (userId: string) => void,
  ): Promise<ActiveUser> {
    if (!owner || !company) throw closed();
    const invitation = await this.open(tx, code);
    const { id, companyId, employeeId, email, name } = invitation;
    const stopped = await assertCanJoin(tx, { employeeId, email });
    // Its row before those of the invitations, as the deletion takes them
    if (stopped && !(await lockActiveUser(tx, stopped.id))) throw closed();
    const userId = stopped?.id ?? employeeId;
    onConnect(userId);
    await this.connect(userId, { organizationId: companyId, employeeId });

    const now = new Date();
    await tx.companyInvitation.update({
      where: { id },
      data: { acceptedAt: now },
    });
    if (stopped) {
      return asActive(
        await tx.account.update({
          where: { id: userId },
          data: { passwordHash, deactivatedAt: null },
        }),
      );
    }
    // As in `SignInService.register`
    const deleted = await tx.account.findFirst({
      where: { emailHash: hashEmail(email), deletedAt: { not: null } },
      orderBy: { deletedAt: 'desc' },
    });
    return asActive(
      await tx.account.create({
        data: {
          id: userId,
          email,
          name,
          passwordHash,
          // The link came to this address
          emailVerified: now,
          companyId,
          employeeId,
          limitsId: deleted && limitsIdOf(deleted),
          sharingBlockedAt: deleted?.sharingBlockedAt,
        },
      }),
    );
  }

  /**
   * Stops the account in `api` after a failure here, or one of `api` itself,
   * which may have connected it all the same. In a turn of its own, as the next
   * try may have let the person in by now. When it does not work out, it is
   * repeated after the answer.
   */
  private async undo(
    ownerId: string,
    userId: string,
    claims: CompanyAccountClaims,
    triesLeft = UNDO_TRIES,
  ): Promise<void> {
    try {
      await this.turns.take(ownerId, async ({ tx, company }) => {
        // Deleting the owner has left orders that delete all of it
        if (!company) return;
        const user = await tx.account.findUnique({ where: { id: userId } });
        if (user && !user.deactivatedAt) return;
        await stopInApi(this.api, userId, claims);
      });
    } catch (error) {
      // The employee is gone, and the account with them
      if (error instanceof ApiAnswerError && error.status === 404) return;
      if (triesLeft <= 1) {
        reportError(error, { operation: 'stop-company-account' });
        return;
      }
      setTimeout(
        () => void this.undo(ownerId, userId, claims, triesLeft - 1),
        UNDO_PAUSE_MS,
      ).unref();
    }
  }

  /** `api` gives the account to the employee. */
  private async connect(
    userId: string,
    claims: CompanyAccountClaims,
  ): Promise<void> {
    try {
      await this.api.put(
        '/internal/company-account',
        { subject: userId, audience: COMPANY_ACCOUNT_AUDIENCE },
        claims,
      );
    } catch (error) {
      // The company has deleted the employee
      if (error instanceof ApiAnswerError && error.status === 404) {
        throw closed();
      }
      reportError(error, { operation: 'open-company-account' });
      throw new ServiceUnavailableException('Try again later');
    }
  }

  private async open(
    db: Pick<Prisma.TransactionClient, 'companyInvitation'>,
    code: string,
  ): Promise<CompanyInvitation> {
    const invitation = await db.companyInvitation.findUnique({
      where: { codeHash: hashOf(code) },
    });
    if (!invitation) throw new NotFoundException();
    const { acceptedAt, revokedAt, expiresAt } = invitation;
    if (acceptedAt || revokedAt || expiresAt <= new Date()) throw closed();
    return invitation;
  }
}

/**
 * Refuses (409) an employee who can sign in already, and an email that is not
 * free. Returns the stopped account of the employee, which the invitation lets
 * in again.
 */
async function assertCanJoin(
  tx: Prisma.TransactionClient,
  { employeeId, email }: { employeeId: string; email: string },
): Promise<Account | null> {
  const account = await tx.account.findUnique({ where: { employeeId } });
  if (account && !account.deactivatedAt) {
    throw new RefusedException('HAS_ACCOUNT', 'The employee has an account');
  }
  if (account && account.email !== email) {
    throw new RefusedException(
      'OTHER_EMAIL',
      'The account of the employee has another one',
    );
  }
  if (!account && (await tx.account.count({ where: { email } }))) {
    throw new EmailTakenException();
  }
  return account;
}

/** Refuses (429, 503) what is over a limit of the day. */
async function assertWithinLimits(
  tx: Prisma.TransactionClient,
  { limitsId, emailHash }: { limitsId: string; emailHash: string },
): Promise<void> {
  const createdAt = { gt: new Date(Date.now() - DAY_MS) };
  /** When there is room again, if `limit` is reached. */
  const fullUntil = async (where: object, limit: number) => {
    const sent = await tx.companyInvitation.findMany({
      where: { ...where, createdAt },
      orderBy: { createdAt: 'desc' },
      take: limit,
      select: { createdAt: true },
    });
    return sent.length === limit
      ? new Date(sent[limit - 1].createdAt.getTime() + DAY_MS)
      : undefined;
  };
  for (const [where, limit] of [
    [{ limitsId }, INVITATIONS_A_DAY],
    [{ emailHash }, INVITATIONS_TO_EMAIL_A_DAY],
  ] as const) {
    const until = await fullUntil(where, limit);
    if (until) throw new LimitReachedException('invitations', limit, until);
  }
  const until = await fullUntil({}, INVITATIONS_OF_ALL_A_DAY);
  if (until)
    throw new ServiceLimitReachedException(until, 'sent all the invitations');
}

const hashOf = (code: string) =>
  createHash('sha256').update(code).digest('hex');

const closed = () => new GoneException('The invitation is closed');

class RefusedException extends ConflictException {
  constructor(code: CompanyInvitationRefusedDto['code'], message: string) {
    const body: CompanyInvitationRefusedDto = {
      statusCode: HttpStatus.CONFLICT,
      message,
      code,
    };
    super(body);
  }
}

class EmailTakenException extends RefusedException {
  constructor() {
    super('EMAIL_TAKEN', 'The email is in use');
  }
}
