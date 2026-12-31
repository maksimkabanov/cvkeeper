import {
  ConflictException,
  ForbiddenException,
  HttpStatus,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { lockCompany, membershipOf } from '../access/membership';
import { ProfileAccess } from '../access/profile-access';
import { NotificationType, Prisma, RevisionStatus } from '../generated/client';
import { notify } from '../notifications/notify';
import { assertPhoto } from '../photos/stored-photos';
import { PrismaService } from '../prisma.service';
import { toJson } from '../profile-data/profile-data.service';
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
  DecideRevisionDto,
  ProposeRevisionDto,
  RevisionAnswerDto,
} from './revisions.dto';

const SHOWN = {
  status: true,
  content: true,
  base: true,
  baseUpdatedAt: true,
  updatedAt: true,
  decidedAt: true,
  reviewedUntil: true,
} satisfies Prisma.ProfileRevisionSelect;

type Shown = Prisma.ProfileRevisionGetPayload<{ select: typeof SHOWN }>;

const toDto = (revision: Shown): RevisionAnswerDto => ({
  revision: { ...revision, reviewedUntil: heldUntil(revision) },
});

const notFound = (id: string) =>
  new NotFoundException(`ProfileData with ID ${id} not found`);

const conflict = (
  code: 'VERSION_CHANGED' | 'NO_PENDING_REVISION',
  message: string,
) => new ConflictException({ statusCode: HttpStatus.CONFLICT, message, code });

/**
 * What employees propose to change in the profiles shared with them. The profile
 * itself, which is printed and which readers of links get, changes only when a
 * manager accepts.
 */
@Injectable()
export class RevisionsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly users: UsersService,
    private readonly access: ProfileAccess,
  ) {}

  /**
   * Their own one for the employee, whatever became of it; for a manager only
   * one to decide on.
   */
  async find(profileId: string, userId: string): Promise<RevisionAnswerDto> {
    const [profile, membership] = await Promise.all([
      this.prisma.profileData.findFirst({
        where: { ...(await this.access.readable(userId)), id: profileId },
        select: { id: true },
      }),
      membershipOf(this.prisma, userId),
    ]);
    if (!profile) throw notFound(profileId);
    const revision = await this.prisma.profileRevision.findFirst({
      where: {
        profileDataId: profileId,
        ...(membership?.role
          ? { status: RevisionStatus.PENDING }
          : { authorUserId: userId }),
      },
      select: SHOWN,
    });
    return revision ? toDto(revision) : { revision };
  }

  /** Stores the version of the employee and tells the managers of a new one. */
  propose(
    profileId: string,
    userId: string,
    { content, updatedAt }: ProposeRevisionDto,
  ): Promise<RevisionAnswerDto> {
    return this.inCompany(userId, profileId, async (tx, organizationId) => {
      const profile = await tx.profileData.findFirst({
        where: { ...(await this.access.proposable(userId, tx)), id: profileId },
        select: { content: true, updatedAt: true },
      });
      if (!profile) return this.refuseProposal(tx, profileId, userId);
      const pending = await tx.profileRevision.findFirst({
        where: { profileDataId: profileId, status: RevisionStatus.PENDING },
        select: { updatedAt: true, reviewedUntil: true },
      });
      if (pending) assertNotHeld(pending);
      const startedFrom = pending ?? profile;
      if (startedFrom.updatedAt.getTime() !== Date.parse(updatedAt)) {
        throw conflict(
          'VERSION_CHANGED',
          'This was changed since it was loaded',
        );
      }
      await assertPhoto(tx, userId, content);
      const text = {
        content: toJson(content),
        updatedAt: new Date(),
        ...NO_LEASE,
      };
      const anew = {
        ...text,
        authorUserId: userId,
        status: RevisionStatus.PENDING,
        base: profile.content ?? Prisma.DbNull,
        baseUpdatedAt: profile.updatedAt,
        decidedById: null,
        decidedAt: null,
      };
      const revision = await tx.profileRevision.upsert({
        where: { profileDataId: profileId },
        create: { ...anew, profileDataId: profileId },
        update: pending ? text : anew,
        select: SHOWN,
      });
      if (!pending) {
        const managers = await tx.organizationManager.findMany({
          where: { organizationId },
          select: { userId: true },
        });
        await notify(
          tx,
          NotificationType.REVISION_PROPOSED,
          profileId,
          managers.map((manager) => manager.userId),
        );
      }
      return toDto(revision);
    });
  }

  /** Takes back a revision nobody has decided on, or forgets a refused one. */
  async withdraw(profileId: string, userId: string): Promise<void> {
    await this.inCompany(userId, profileId, async (tx) => {
      const mine = {
        profileDataId: profileId,
        authorUserId: userId,
        status: { not: RevisionStatus.ACCEPTED },
        profileData: await this.access.readable(userId, tx),
      };
      const revision = await tx.profileRevision.findFirst({
        where: mine,
        select: { reviewedUntil: true },
      });
      if (revision) assertNotHeld(revision);
      const { count } = await tx.profileRevision.deleteMany({ where: mine });
      if (count === 0) {
        throw conflict('NO_PENDING_REVISION', 'There is nothing to take back');
      }
      await notify(tx, NotificationType.REVISION_PROPOSED, profileId, []);
    });
  }

  /**
   * Keeps the employee from changing what a manager reads, for a while: the page
   * asks again as long as it is read. 409 when it is not the text on the screen.
   */
  startReview(
    profileId: string,
    userId: string,
    { updatedAt }: StartReviewDto,
  ): Promise<ReviewLeaseDto> {
    return this.inCompany(userId, profileId, async (tx) => {
      const revision = await this.pendingFor(tx, profileId, userId);
      if (revision.updatedAt.getTime() !== Date.parse(updatedAt)) {
        throw conflict('VERSION_CHANGED', 'It was changed since it was loaded');
      }
      const lease = newLease(revision, userId);
      await tx.profileRevision.update({
        where: { id: revision.id },
        data: lease,
      });
      return { reviewedUntil: lease.reviewedUntil };
    });
  }

  /** Lets the employee go on, unless another manager reads it meanwhile. */
  async stopReview(profileId: string, userId: string): Promise<void> {
    await this.prisma.profileRevision.updateMany({
      where: { profileDataId: profileId, reviewedById: userId },
      data: NO_LEASE,
    });
  }

  /** The revision a manager is to decide on. */
  private async pendingFor(
    tx: Prisma.TransactionClient,
    profileId: string,
    userId: string,
  ) {
    const editable = await this.access.editable(userId, tx);
    const where = { ...editable, id: profileId };
    if ((await tx.profileData.count({ where })) === 0) {
      await this.refuseProposal(tx, profileId, userId);
    }
    const revision = await tx.profileRevision.findFirst({
      where: { profileDataId: profileId, status: RevisionStatus.PENDING },
      select: {
        id: true,
        content: true,
        updatedAt: true,
        authorUserId: true,
        reviewedById: true,
        reviewedUntil: true,
      },
    });
    if (!revision) {
      throw conflict('NO_PENDING_REVISION', 'It has been decided already');
    }
    return revision;
  }

  /**
   * Takes the whole version of the employee or leaves the profile as it is. Of
   * two managers who decide at once the second gets a 409, and so does one who
   * accepts what they have not seen: a later text or over a changed profile.
   */
  async decide(
    profileId: string,
    userId: string,
    { decision, revisionUpdatedAt, profileUpdatedAt }: DecideRevisionDto,
  ): Promise<void> {
    await this.inCompany(userId, profileId, async (tx) => {
      const editable = {
        ...(await this.access.editable(userId, tx)),
        id: profileId,
      };
      const revision = await this.pendingFor(tx, profileId, userId);
      const changed = () =>
        conflict('VERSION_CHANGED', 'This was changed since it was loaded');
      if (revision.updatedAt.getTime() !== Date.parse(revisionUpdatedAt)) {
        throw changed();
      }
      const accepted = decision === RevisionStatus.ACCEPTED;
      if (accepted) {
        const { count } = await tx.profileData.updateMany({
          where: { ...editable, updatedAt: new Date(profileUpdatedAt) },
          data: { content: revision.content ?? Prisma.JsonNull },
        });
        if (count === 0) throw changed();
      }
      await tx.profileRevision.update({
        where: { id: revision.id },
        data: {
          status: decision,
          base: Prisma.DbNull,
          ...(accepted && { content: Prisma.DbNull }),
          decidedById: userId,
          decidedAt: new Date(),
          ...NO_LEASE,
        },
      });
      const { authorUserId } = revision;
      const { REVISION_ACCEPTED, REVISION_REJECTED } = NotificationType;
      await notify(tx, NotificationType.REVISION_PROPOSED, profileId, []);
      await notify(
        tx,
        REVISION_ACCEPTED,
        profileId,
        accepted ? [authorUserId] : [],
      );
      await notify(
        tx,
        REVISION_REJECTED,
        profileId,
        accepted ? [] : [authorUserId],
      );
    });
  }

  /**
   * One change of the revisions of a company at a time. The profile is kept from
   * being deleted before anything that goes with it is locked.
   */
  private inCompany<T>(
    userId: string,
    profileId: string,
    change: (
      tx: Prisma.TransactionClient,
      organizationId: string,
    ) => Promise<T>,
  ): Promise<T> {
    return this.prisma.$transaction(async (tx) => {
      await this.users.lockActive(tx, userId);
      const membership = await membershipOf(tx, userId);
      if (!membership) throw notFound(profileId);
      const { organizationId } = membership;
      await lockCompany(tx, organizationId);
      await tx.$queryRaw`
        SELECT 1 FROM "ProfileData" WHERE "id" = ${profileId} FOR KEY SHARE`;
      return change(tx, organizationId);
    });
  }

  /** 403 for who may only read the profile, else 404. */
  private async refuseProposal(
    tx: Prisma.TransactionClient,
    profileId: string,
    userId: string,
  ): Promise<never> {
    const readable = await tx.profileData.count({
      where: { ...(await this.access.readable(userId, tx)), id: profileId },
    });
    if (readable === 0) throw notFound(profileId);
    throw new ForbiddenException('The user may not do this with the record');
  }
}
