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
import { CompanyInvitation, Prisma, type User } from '../generated/client';
import { ApiAnswerError, InternalApiService } from '../internal-api.service';
import {
  LimitReachedException,
  ServiceLimitReachedException,
} from '../limit-reached';
import { CodeMailService } from '../mail/code-mail.service';
import type { MailLanguage } from '../mail/mail-language';
import { PrismaService } from '../prisma.service';
import { TokenService } from '../tokens/token.service';
import type { AuthSession } from '../types';
import {
  type ActiveUser,
  asActive,
  limitsIdOf,
  lockActiveUser,
  lockCompanyOf,
  isDuplicate,
} from '../users';
import { TURN_TIMEOUT_MS, openInvitation } from './company-account';
import { askInvited, stopInApi } from './company-api';
import {
  AcceptCompanyInvitationDto,
  CompanyInvitationDto,
  CompanyInvitationRefusedDto,
  SendCompanyInvitationDto,
} from './company-invitations.dto';

const MINUTE_MS = 60 * 1000;
const DAY_MS = 24 * 60 * MINUTE_MS;
/** The email and the privacy policy name it. */
export const INVITATION_TTL_MS = 7 * DAY_MS;
/** Anyone can make a company, so these keep it from sending mail to the world. */
export const INVITATIONS_A_DAY = 50;
export const INVITATIONS_TO_EMAIL_A_DAY = 3;
export const INVITATIONS_OF_ALL_A_DAY = 500;

/**
 * Invitations to an account that belongs to a company. An account exists here
 * and in `api`, which share no transaction: `api` connects it with the employee
 * first, and only then is it made here, so a failure never leaves an account
 * that holds the email. Its id is that of the employee, for the next try to go
 * on with the same one. Everything about one company takes turns under
 * `lockCompanyOf`, the question to `api` included.
 */
@Injectable()
export class CompanyInvitationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly api: InternalApiService,
    private readonly mail: CodeMailService,
    private readonly tokens: TokenService,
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
    await this.prisma.$transaction(
      async (tx) => {
        // The access token may outlive an account deleted on another device
        const owner = await lockActiveUser(tx, ownerId);
        if (!owner) throw new UnauthorizedException('User not found');
        if (!(await lockCompanyOf(tx, ownerId))) {
          await tx.company.create({ data: { id: organizationId, ownerId } });
        }
        const now = new Date();
        const limitsId = limitsIdOf(owner);
        const emailHash = hashEmail(email);
        await assertWithinLimits(tx, { limitsId, emailHash });
        const last = await tx.companyInvitation.count({
          where: {
            employeeId,
            createdAt: { gt: new Date(now.getTime() - MINUTE_MS) },
          },
        });
        if (last) {
          throw new HttpException(
            'Invited less than a minute ago',
            HttpStatus.TOO_MANY_REQUESTS,
          );
        }
        await assertCanJoin(tx, { employeeId, email });
        await tx.companyInvitation.updateMany({
          where: { employeeId, ...openInvitation() },
          data: { revokedAt: now },
        });
        await tx.companyInvitation.create({
          data: {
            codeHash: hashOf(code),
            companyId: organizationId,
            companyName,
            employeeId,
            name: fullName,
            email,
            limitsId,
            emailHash,
            expiresAt: new Date(now.getTime() + INVITATION_TTL_MS),
          },
        });
      },
      { timeout: TURN_TIMEOUT_MS },
    );
    this.mail.sendCompanyInvitation(email, code, language);
  }

  /** The link of the employee stops working. Safe to repeat. */
  async cancel(ownerId: string, employeeId: string): Promise<void> {
    const company = await this.prisma.company.findUnique({
      where: { ownerId },
    });
    if (!company) return;
    await this.prisma.$transaction(
      async (tx) => {
        // Whoever is accepting it now is let in first, and then seen in the list
        await lockActiveUser(tx, ownerId);
        await lockCompanyOf(tx, ownerId);
        await tx.companyInvitation.updateMany({
          where: { companyId: company.id, employeeId, ...openInvitation() },
          data: { revokedAt: new Date() },
        });
      },
      { timeout: TURN_TIMEOUT_MS },
    );
  }

  /** What the link offers, to anyone who has it. */
  async find(code: string): Promise<CompanyInvitationDto> {
    const { companyName, name, email, expiresAt, employeeId } = await this.open(
      this.prisma,
      code,
    );
    const account = await this.prisma.user.count({ where: { employeeId } });
    return { companyName, name, email, expiresAt, returning: account > 0 };
  }

  /** Makes the account, or lets the stopped one in again, and signs in to it. */
  async accept({
    code,
    password,
    rememberMe = false,
  }: AcceptCompanyInvitationDto): Promise<AuthSession> {
    await this.open(this.prisma, code);
    const passwordHash = await bcrypt.hash(password, 10);
    const user = await this.prisma.$transaction(
      (tx) => this.join(tx, code, passwordHash),
      { timeout: TURN_TIMEOUT_MS },
    );
    return this.tokens.createSession(user, rememberMe);
  }

  private async join(
    tx: Prisma.TransactionClient,
    code: string,
    passwordHash: string,
  ): Promise<ActiveUser> {
    const { id, companyId, employeeId, email, name } = await this.lockOpen(
      tx,
      code,
    );
    const stopped = await assertCanJoin(tx, { employeeId, email });
    const userId = stopped?.id ?? employeeId;
    const claims = { organizationId: companyId, employeeId };
    await this.connect(userId, claims);
    try {
      const now = new Date();
      await tx.companyInvitation.update({
        where: { id },
        data: { acceptedAt: now },
      });
      if (stopped) {
        return asActive(
          await tx.user.update({
            where: { id: userId },
            data: { passwordHash, deactivatedAt: null },
          }),
        );
      }
      // As in `SignInService.register`
      const deleted = await tx.user.findFirst({
        where: { emailHash: hashEmail(email), deletedAt: { not: null } },
        orderBy: { deletedAt: 'desc' },
      });
      return asActive(
        await tx.user.create({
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
    } catch (error) {
      // Still in turn: the locks last until the transaction has ended
      await stopInApi(this.api, userId, claims).catch((failure) =>
        reportError(failure, { operation: 'stop-company-account' }),
      );
      // Somebody signed up with the email at the same moment
      throw isDuplicate(error) ? emailTaken() : error;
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

  /**
   * The invitation of the link, still open, under the locks of whoever adds an
   * account to a company (`lockCompanyOf`).
   */
  private async lockOpen(tx: Prisma.TransactionClient, code: string) {
    const { companyId } = await this.open(tx, code);
    const company = await tx.company.findUnique({ where: { id: companyId } });
    if (
      !company ||
      !(await lockActiveUser(tx, company.ownerId)) ||
      !(await lockCompanyOf(tx, company.ownerId))
    ) {
      throw closed();
    }
    return this.open(tx, code);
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
): Promise<User | null> {
  const account = await tx.user.findUnique({ where: { employeeId } });
  if (account && !account.deactivatedAt) {
    throw refused('HAS_ACCOUNT', 'The employee has an account');
  }
  if (account && account.email !== email) {
    throw refused('OTHER_EMAIL', 'The account of the employee has another one');
  }
  if (!account && (await tx.user.count({ where: { email } }))) {
    throw emailTaken();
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
  if (until) throw new ServiceLimitReachedException(until, 'invitations');
}

const hashOf = (code: string) =>
  createHash('sha256').update(code).digest('hex');

const closed = () => new GoneException('The invitation is closed');

const refused = (
  code: CompanyInvitationRefusedDto['code'],
  message: string,
) => {
  const body: CompanyInvitationRefusedDto = {
    statusCode: HttpStatus.CONFLICT,
    message,
    code,
  };
  return new ConflictException(body);
};

const emailTaken = () => refused('EMAIL_TAKEN', 'The email is in use');
