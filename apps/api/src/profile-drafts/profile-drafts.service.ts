import {
  ConflictException,
  ForbiddenException,
  HttpStatus,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Account } from '@repo/common-auth';
import {
  lockCompany,
  lockManaged,
  type Membership,
  membershipOf,
} from '../access/membership';
import { ProfileAccess } from '../access/profile-access';
import {
  DraftStatus,
  EmployeeAccess,
  NotificationType,
  Prisma,
  ProfileVisibility,
} from '../generated/client';
import { notify, notifyOfDraft } from '../notifications/notify';
import {
  afterCursor,
  LIST_ORDER,
  pageArgs,
  PageQueryDto,
  toPage,
} from '../pagination/pagination';
import { assertPhoto } from '../photos/stored-photos';
import { PrismaService } from '../prisma.service';
import type { JsonResumeDto } from '../profile-data/dto/json-resume.dto';
import {
  ProfileDataService,
  toJson,
} from '../profile-data/profile-data.service';
import {
  assertNotHeld,
  heldUntil,
  newLease,
  NO_LEASE,
  ReviewLeaseDto,
  StartReviewDto,
} from '../reviews/review-lease';
import { UsersService } from '../users/users.service';
import {
  CreateDraftDto,
  DecideDraftDto,
  DraftConflictDto,
  DraftDecidedDto,
  DraftDto,
  DraftListDto,
  DRAFTS_MAX,
  SendDraftDto,
  UpdateDraftDto,
} from './profile-drafts.dto';
import { ownDrafts, visibleDrafts } from './visible-drafts';

const SUMMARY = {
  id: true,
  title: true,
  project: true,
  status: true,
  comment: true,
  updatedAt: true,
  reviewedUntil: true,
  employee: { select: { id: true, fullName: true } },
} satisfies Prisma.ProfileDraftSelect;
const WHOLE = {
  ...SUMMARY,
  content: true,
  basedOnId: true,
} satisfies Prisma.ProfileDraftSelect;

const shown = <T extends { reviewedUntil: Date | null }>(draft: T): T => ({
  ...draft,
  reviewedUntil: heldUntil(draft),
});

const notFound = (id: string) =>
  new NotFoundException(`Draft with ID ${id} not found`);

const conflict = (code: DraftConflictDto['code'], message: string) => {
  const body: DraftConflictDto = {
    statusCode: HttpStatus.CONFLICT,
    message,
    code,
  };
  return new ConflictException(body);
};

const changed = () =>
  conflict('VERSION_CHANGED', 'The draft was changed since it was loaded');

/**
 * New profiles employees offer their company. A draft is of the employee alone
 * until they send it; only a manager who accepts makes a profile of it.
 */
@Injectable()
export class ProfileDraftsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly users: UsersService,
    private readonly profiles: ProfileDataService,
    private readonly access: ProfileAccess,
  ) {}

  async list(userId: string, query: PageQueryDto): Promise<DraftListDto> {
    const { limit, take, after } = pageArgs(query);
    const membership = await membershipOf(this.prisma, userId);
    const where = membership && visibleDrafts(userId, membership);
    const [rows, total] = where
      ? await Promise.all([
          this.prisma.profileDraft.findMany({
            where: { AND: [where, afterCursor(after)] },
            orderBy: LIST_ORDER,
            take,
            select: SUMMARY,
          }),
          this.prisma.profileDraft.count({ where }),
        ])
      : [[], 0];
    const { items, nextCursor } = toPage(rows, limit);
    return { items: items.map(shown), nextCursor, total, limit: DRAFTS_MAX };
  }

  async find(id: string, userId: string): Promise<DraftDto> {
    const membership = await membershipOf(this.prisma, userId);
    const draft =
      membership &&
      (await this.prisma.profileDraft.findFirst({
        where: { ...visibleDrafts(userId, membership), AND: { id } },
        select: WHOLE,
      }));
    if (!draft) throw notFound(id);
    return shown(draft);
  }

  create(userId: string, dto: CreateDraftDto): Promise<DraftDto> {
    return this.inCompany(userId, async (tx, membership) => {
      const { organizationId, role } = membership;
      // They add profiles at once
      if (role) throw new ForbiddenException('Managers offer no profiles');
      const employee = await tx.employee.findFirst({
        where: { userId, organizationId },
        select: { id: true },
      });
      if (!employee) throw new ForbiddenException('Not an employee');
      const where = ownDrafts(userId, membership);
      if ((await tx.profileDraft.count({ where })) >= DRAFTS_MAX) {
        throw conflict('TOO_MANY_DRAFTS', `No more than ${DRAFTS_MAX} drafts`);
      }
      const { basedOnId } = dto;
      if (basedOnId !== undefined) {
        // It must not be deleted before the draft that names it is stored
        await tx.$queryRaw`
          SELECT 1 FROM "ProfileData" WHERE "id" = ${basedOnId} FOR KEY SHARE`;
        const readable = await this.access.readable(userId, tx);
        const where = { ...readable, id: basedOnId };
        if ((await tx.profileData.count({ where })) === 0) {
          throw new NotFoundException(`No profile with ID ${basedOnId}`);
        }
      }
      await assertPhoto(tx, userId, dto.content);
      return tx.profileDraft.create({
        data: {
          title: dto.title,
          project: dto.project,
          content: toJson(dto.content),
          organizationId,
          employeeId: employee.id,
          basedOnId,
        },
        select: WHOLE,
      });
    });
  }

  /** One that is sent stays so: managers decide on the text as it is then. */
  update(
    id: string,
    userId: string,
    { updatedAt, content, title, project }: UpdateDraftDto,
  ): Promise<DraftDto> {
    return this.inCompany(userId, async (tx, membership) => {
      await assertPhoto(tx, userId, content);
      const mine = { ...ownDrafts(userId, membership), id };
      return this.changeIn(tx, mine, updatedAt, {
        title,
        project,
        ...(content && { content: toJson(content) }),
      });
    });
  }

  /** Safe to repeat: one that is sent already is no news to the managers. */
  async send(
    id: string,
    userId: string,
    { updatedAt }: SendDraftDto,
  ): Promise<DraftDto> {
    return this.inCompany(userId, async (tx, membership) => {
      const mine = { ...ownDrafts(userId, membership), id };
      const sent = await tx.profileDraft.findFirst({
        where: { ...mine, status: DraftStatus.PENDING },
        select: WHOLE,
      });
      if (sent) return shown(sent);
      const { organizationId } = membership;
      const draft = await this.changeIn(tx, mine, updatedAt, {
        status: DraftStatus.PENDING,
        comment: '',
        sentAt: new Date(),
      });
      const managers = await tx.organizationManager.findMany({
        where: { organizationId },
        select: { userId: true },
      });
      const ids = managers.map((manager) => manager.userId);
      await notifyOfDraft(tx, NotificationType.DRAFT_REJECTED, id, []);
      await notifyOfDraft(tx, NotificationType.DRAFT_SENT, id, ids);
      return draft;
    });
  }

  /** Takes back one that nobody has decided on. */
  withdraw(
    id: string,
    userId: string,
    { updatedAt }: SendDraftDto,
  ): Promise<DraftDto> {
    return this.inCompany(userId, async (tx, membership) => {
      const mine = { ...ownDrafts(userId, membership), id };
      const { DRAFT, REJECTED } = DraftStatus;
      const over = { ...mine, status: { in: [DRAFT, REJECTED] } };
      if (await tx.profileDraft.count({ where: over })) {
        throw conflict('NOT_PENDING', 'It is not sent, or decided already');
      }
      const back = { status: DRAFT, sentAt: null };
      const draft = await this.changeIn(tx, mine, updatedAt, back);
      await notifyOfDraft(tx, NotificationType.DRAFT_SENT, id, []);
      return draft;
    });
  }

  async remove(id: string, userId: string): Promise<void> {
    await this.inCompany(userId, async (tx, membership) => {
      const draft = await tx.profileDraft.findFirst({
        where: { ...ownDrafts(userId, membership), id },
        select: { reviewedUntil: true },
      });
      if (!draft) throw notFound(id);
      assertNotHeld(draft);
      await tx.profileDraft.delete({ where: { id } });
    });
  }

  /** `RevisionsService.startReview` for a draft. */
  startReview(
    id: string,
    userId: string,
    { updatedAt }: StartReviewDto,
  ): Promise<ReviewLeaseDto> {
    return this.prisma.$transaction(async (tx) => {
      await this.users.lockActive(tx, userId);
      const organizationId = await lockManaged(tx, userId);
      const draft = await tx.profileDraft.findFirst({
        where: { id, organizationId, status: DraftStatus.PENDING },
        select: { updatedAt: true, reviewedById: true, reviewedUntil: true },
      });
      if (!draft) throw conflict('NOT_PENDING', 'It has been decided already');
      if (draft.updatedAt.getTime() !== Date.parse(updatedAt)) throw changed();
      const lease = newLease(draft, userId);
      await tx.profileDraft.update({ where: { id }, data: lease });
      return { reviewedUntil: lease.reviewedUntil };
    });
  }

  async stopReview(id: string, userId: string): Promise<void> {
    await this.prisma.profileDraft.updateMany({
      where: { id, reviewedById: userId },
      data: NO_LEASE,
    });
  }

  /**
   * Makes a profile of the draft, which the company owns and the employee sees,
   * or gives it back. Of two managers who decide at once the second gets a 409,
   * and so does one who has not seen the last text.
   */
  decide(
    id: string,
    account: Account,
    { decision, updatedAt, comment = '' }: DecideDraftDto,
  ): Promise<DraftDecidedDto> {
    const { userId } = account;
    return this.prisma.$transaction(async (tx) => {
      await this.users.lockActive(tx, userId);
      const organizationId = await lockManaged(tx, userId);
      const draft = await tx.profileDraft.findFirst({
        where: { id, organizationId, status: DraftStatus.PENDING },
        select: {
          ...WHOLE,
          employee: { select: { id: true, userId: true } },
        },
      });
      if (!draft) throw conflict('NOT_PENDING', 'It has been decided already');
      if (draft.updatedAt.getTime() !== Date.parse(updatedAt)) throw changed();
      const { employee, title, project } = draft;
      const toldIds = employee.userId ? [employee.userId] : [];
      await notifyOfDraft(tx, NotificationType.DRAFT_SENT, id, []);
      if (decision === 'REJECTED') {
        await tx.profileDraft.update({
          where: { id },
          data: {
            status: DraftStatus.REJECTED,
            comment: comment.trim(),
            updatedAt: new Date(),
            ...NO_LEASE,
          },
        });
        await notifyOfDraft(tx, NotificationType.DRAFT_REJECTED, id, toldIds);
        return {};
      }
      const profile = await this.profiles.createIn(tx, account, {
        title,
        project,
        content: draft.content as unknown as JsonResumeDto,
        employeeId: employee.id,
        visibility: ProfileVisibility.SHARED_WITH_EMPLOYEE,
        employeeAccess: EmployeeAccess.EDIT,
      });
      await tx.profileDraft.delete({ where: { id } });
      // Tells the same and more
      await notify(tx, NotificationType.PROFILE_SHARED, profile.id, []);
      await notify(tx, NotificationType.DRAFT_ACCEPTED, profile.id, toldIds);
      return { profileId: profile.id };
    });
  }

  /** A change of a draft by its employee, if it is still the version they saw. */
  private async changeIn(
    tx: Prisma.TransactionClient,
    mine: ReturnType<typeof ownDrafts> & { id: string },
    updatedAt: string,
    data: Prisma.ProfileDraftUpdateManyMutationInput,
  ): Promise<DraftDto> {
    const draft = await tx.profileDraft.findFirst({
      where: mine,
      select: { updatedAt: true, reviewedUntil: true },
    });
    if (!draft) throw notFound(mine.id);
    assertNotHeld(draft);
    if (draft.updatedAt.getTime() !== Date.parse(updatedAt)) throw changed();
    return tx.profileDraft.update({
      where: { id: mine.id },
      data: { ...data, updatedAt: new Date(), ...NO_LEASE },
      select: WHOLE,
    });
  }

  /** 403 for individuals. A new manager keeps the drafts they had. */
  private inCompany<T>(
    userId: string,
    act: (tx: Prisma.TransactionClient, membership: Membership) => Promise<T>,
  ): Promise<T> {
    return this.prisma.$transaction(async (tx) => {
      await this.users.lockActive(tx, userId);
      const found = await membershipOf(tx, userId);
      if (found) await lockCompany(tx, found.organizationId);
      // It may have changed during the wait
      const membership = await membershipOf(tx, userId);
      if (!membership) throw new ForbiddenException('Not of a company');
      return act(tx, membership);
    });
  }
}
