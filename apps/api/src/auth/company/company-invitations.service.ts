import { createHash, randomBytes } from 'node:crypto';
import {
  ConflictException,
  GoneException,
  HttpException,
  HttpStatus,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';

import { companiesEnabled } from '../../companies/companies-enabled';
import {
  companyOwnedBy,
  invitedEmployee,
  openEmployeeAccount,
  ownerOfCompany,
} from '../../companies/company-accounts';
import { hashEmail } from '../email-hash';
import {
  CompanyInvitation,
  Prisma,
  type Account,
} from '../../generated/client';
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
import {
  COMPANY_WAIT,
  forgottenInvitation,
  openInvitation,
} from './company-account';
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
 * Invitations to an account that belongs to a company. Every change locks the
 * row of the owner's account first, so the changes of one company wait for each
 * other, and for the deletion of the owner.
 */
@Injectable()
export class CompanyInvitationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly mail: CodeMailService,
    private readonly tokens: TokenService,
  ) {}

  /** Sends a new link; the last one of the employee stops working. */
  async send(
    ownerId: string,
    { employeeId, email }: SendCompanyInvitationDto,
    language: MailLanguage,
  ): Promise<void> {
    const code = randomBytes(24).toString('base64url');
    const taken = await this.prisma.$transaction(async (tx) => {
      const owner = await lockActiveUser(tx, ownerId);
      // The access token may outlive an account deleted on another device
      if (!owner) throw new UnauthorizedException('User not found');
      const invited = companiesEnabled()
        ? await invitedEmployee(tx, ownerId, employeeId)
        : undefined;
      if (!invited) {
        throw new NotFoundException('No such employee in a company of yours');
      }
      const { organizationId, companyName, fullName } = invited;
      // Nothing reads it any more but the previous release, which deletes the
      // accounts of a company by it. Goes with the table
      await tx.company.createMany({
        data: [{ id: organizationId, ownerId }],
        skipDuplicates: true,
      });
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
    }, COMPANY_WAIT);
    if (taken) throw taken;
    this.mail.sendCompanyInvitation(email, code, language);
  }

  /** The link of the employee stops working. Safe to repeat. */
  async cancel(ownerId: string, employeeId: string): Promise<void> {
    const companyId = await companyOwnedBy(this.prisma, ownerId);
    if (!companyId) return;
    await this.prisma.$transaction(async (tx) => {
      // Whoever is accepting it now is let in first, and then seen in the list
      await lockActiveUser(tx, ownerId);
      await tx.companyInvitation.updateMany({
        where: { companyId, employeeId, ...openInvitation() },
        data: { revokedAt: new Date() },
      });
    }, COMPANY_WAIT);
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
    const { companyId } = await this.open(this.prisma, code);
    const ownerId = await ownerOfCompany(this.prisma, companyId);
    if (!ownerId || !companiesEnabled()) throw closed();
    const passwordHash = await bcrypt.hash(password, 10);
    const user = await this.prisma
      .$transaction(
        (tx) => this.join(tx, ownerId, code, passwordHash),
        COMPANY_WAIT,
      )
      .catch((error: unknown) => {
        // Somebody signed up with the email at the same moment
        throw isDuplicate(error) ? new EmailTakenException() : error;
      });
    return this.tokens.createSession(user, rememberMe);
  }

  private async join(
    tx: Prisma.TransactionClient,
    ownerId: string,
    code: string,
    passwordHash: string,
  ): Promise<ActiveUser> {
    if (!(await lockActiveUser(tx, ownerId))) throw closed();
    const invitation = await this.open(tx, code);
    const { id, companyId, employeeId, email, name } = invitation;
    const stopped = await assertCanJoin(tx, { employeeId, email });
    // Its row before those of the invitations, as the deletion takes them
    if (stopped && !(await lockActiveUser(tx, stopped.id))) throw closed();
    const now = new Date();
    const user = stopped
      ? await tx.account.update({
          where: { id: stopped.id },
          data: { passwordHash, deactivatedAt: null },
        })
      : await this.create(tx, {
          id: employeeId,
          email,
          name,
          passwordHash,
          // The link came to this address
          emailVerified: now,
          companyId,
          employeeId,
        });
    await tx.companyInvitation.update({
      where: { id },
      data: { acceptedAt: now },
    });
    const opened = await openEmployeeAccount(tx, {
      userId: user.id,
      organizationId: companyId,
      employeeId,
    });
    // The company has deleted the employee
    if (!opened) throw closed();
    return asActive(user);
  }

  /** The account goes on with the limits of a deleted one, as in `SignInService.register`. */
  private async create(
    tx: Prisma.TransactionClient,
    data: Prisma.AccountUncheckedCreateInput & { email: string },
  ): Promise<Account> {
    const deleted = await tx.account.findFirst({
      where: { emailHash: hashEmail(data.email), deletedAt: { not: null } },
      orderBy: { deletedAt: 'desc' },
    });
    return tx.account.create({
      data: {
        ...data,
        limitsId: deleted && limitsIdOf(deleted),
        sharingBlockedAt: deleted?.sharingBlockedAt,
      },
    });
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
