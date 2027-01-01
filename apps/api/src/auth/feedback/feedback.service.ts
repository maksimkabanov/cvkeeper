import {
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';

import { pageArgs, toPage } from '../admin/paging';
import { FeedbackType } from '../../generated/client';
import { LimitReachedException } from '../limit-reached';
import { CodeMailService } from '../mail/code-mail.service';
import { PrismaService } from '../../prisma.service';
import { findActiveUser, idsWithLimitsOf } from '../users';
import { DAY_MS } from '../../durations';
import {
  AddFeedbackDto,
  FeedbackPageDto,
  FeedbackQueryDto,
} from './feedback.dto';

/** Messages of one user in 24 hours: more than a person writes, too few to flood us. */
export const FEEDBACK_A_DAY = 10;
const BROWSER_MAX_LENGTH = 300;

/** What users write to us from the workplace, and the admin's list of it. */
@Injectable()
export class FeedbackService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly mail: CodeMailService,
  ) {}

  async add(
    userId: string,
    { type, text, page, viewport, version }: AddFeedbackDto,
    { language, browser = '' }: { language: string; browser?: string },
  ): Promise<void> {
    // The access token may outlive an account deleted on another device
    const user = await findActiveUser(this.prisma, userId);
    if (!user) throw new UnauthorizedException('User not found');

    // The feedback of a deleted account of the same email counts too
    const lastDay = await this.prisma.feedback.findMany({
      where: {
        userId: { in: await idsWithLimitsOf(this.prisma, user) },
        createdAt: { gt: new Date(Date.now() - DAY_MS) },
      },
      orderBy: { createdAt: 'desc' },
      take: FEEDBACK_A_DAY,
      select: { createdAt: true },
    });
    if (lastDay.length >= FEEDBACK_A_DAY) {
      const freeing = lastDay[lastDay.length - 1].createdAt;
      throw new LimitReachedException(
        'feedback',
        FEEDBACK_A_DAY,
        new Date(freeing.getTime() + DAY_MS),
      );
    }

    await this.prisma.feedback.create({
      data: {
        userId,
        type: type ?? FeedbackType.OTHER,
        text,
        page,
        viewport,
        version,
        language,
        browser: browser.slice(0, BROWSER_MAX_LENGTH),
      },
    });
    this.mail.sendAdminNotice('feedback');
  }

  /** A page of the feedback for the admin, newest first, with who wrote it. */
  async page(query: FeedbackQueryDto): Promise<FeedbackPageDto> {
    const { limit, take, after, orderBy } = pageArgs(query);
    // Without a text: of a deleted account
    const written = { text: { not: null } };
    const states = {
      open: { fixedAt: null },
      fixed: { fixedAt: { not: null } },
    };
    const inState = query.state ? states[query.state] : {};
    const [rows, open] = await Promise.all([
      this.prisma.feedback.findMany({
        where: { AND: [written, inState, after] },
        orderBy,
        take,
      }),
      this.prisma.feedback.count({
        where: { AND: [written, states.open] },
      }),
    ]);
    const { items, nextCursor } = toPage(rows, limit);
    const users = await this.prisma.account.findMany({
      where: { id: { in: items.map(({ userId }) => userId) } },
      select: { id: true, name: true, email: true },
    });
    const userOf = new Map(users.map((user) => [user.id, user]));
    return {
      items: items.map(({ userId, text, ...feedback }) => ({
        ...feedback,
        text: text ?? '',
        name: userOf.get(userId)?.name ?? '',
        email: userOf.get(userId)?.email ?? '',
      })),
      nextCursor,
      open,
    };
  }

  /** Marks feedback as fixed or open; marking it again keeps the first date. */
  async mark(id: string, fixed: boolean): Promise<void> {
    const feedback = await this.prisma.feedback.findUnique({ where: { id } });
    if (!feedback || feedback.text === null) throw new NotFoundException();
    if ((feedback.fixedAt !== null) === fixed) return;
    // updateMany: the account may be deleted meanwhile
    await this.prisma.feedback.updateMany({
      where: { id },
      data: { fixedAt: fixed ? new Date() : null },
    });
  }
}
