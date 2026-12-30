import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { CommonJwtAuthGuard, CurrentUserId } from '@repo/common-auth';
import { membershipOf } from '../access/membership';
import { ProfileAccess } from '../access/profile-access';
import { CompaniesGuard } from '../companies/companies.guard';
import { NotificationType, Prisma } from '../generated/client';
import {
  decodePosition,
  encodePosition,
  PAGE_LIMIT_DEFAULT,
  PageQueryDto,
} from '../pagination/pagination';
import { visibleDrafts } from '../profile-drafts/visible-drafts';
import { PrismaService } from '../prisma.service';
import { NotificationListDto, ReadNotificationsDto } from './notifications.dto';

@ApiTags('notifications')
@ApiBearerAuth()
@UseGuards(CommonJwtAuthGuard, CompaniesGuard)
@Controller('api/notifications')
export class NotificationsController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: ProfileAccess,
  ) {}

  @Get()
  @ApiOperation({ summary: 'What the user of a company was told' })
  @ApiResponse({ status: 200, type: NotificationListDto })
  async list(
    @CurrentUserId() userId: string,
    @Query() { limit = PAGE_LIMIT_DEFAULT, cursor }: PageQueryDto,
  ): Promise<NotificationListDto> {
    const after = cursor === undefined ? undefined : decodePosition(cursor);
    const membership = await membershipOf(this.prisma, userId);
    const visible: Prisma.NotificationWhereInput = {
      userId,
      // Told while they could see it, which may be over
      OR: [
        {
          profileData: await this.access.readable(userId),
          ...(!membership?.role && {
            type: { not: NotificationType.REVISION_PROPOSED },
          }),
        },
        ...(membership ? [{ draft: visibleDrafts(userId, membership) }] : []),
      ],
    };
    const unread = await this.prisma.notification.count({
      where: { ...visible, readAt: null },
    });
    const found = await this.prisma.notification.findMany({
      where: {
        ...visible,
        ...(after && {
          AND: {
            OR: [
              { createdAt: { lt: after.time } },
              { createdAt: after.time, id: { lt: after.id } },
            ],
          },
        }),
      },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      // One more tells whether there is a next page
      take: limit + 1,
      select: {
        id: true,
        type: true,
        createdAt: true,
        readAt: true,
        profileData: {
          select: {
            id: true,
            title: true,
            employee: { select: { fullName: true } },
          },
        },
        draft: {
          select: {
            id: true,
            title: true,
            employee: { select: { fullName: true } },
          },
        },
      },
    });
    const rows = found.slice(0, limit);
    const last = rows.at(-1);
    return {
      unread,
      nextCursor:
        found.length > limit && last
          ? encodePosition(last.createdAt, last.id)
          : null,
      items: rows.flatMap(({ readAt, profileData, draft, ...row }) => {
        const about = profileData ?? draft;
        if (!about) return [];
        const { id, title, employee } = about;
        const employeeName = employee?.fullName ?? null;
        return {
          ...row,
          read: readAt !== null,
          profile: { id, title, employeeName },
        };
      }),
    };
  }

  @Post('read')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Mark notifications of the user as read' })
  @ApiResponse({ status: 204, description: 'Marked; unknown ids are ignored' })
  async markRead(
    @CurrentUserId() userId: string,
    @Body() { ids }: ReadNotificationsDto,
  ): Promise<void> {
    await this.prisma.notification.updateMany({
      where: { userId, id: { in: ids }, readAt: null },
      data: { readAt: new Date() },
    });
  }
}
