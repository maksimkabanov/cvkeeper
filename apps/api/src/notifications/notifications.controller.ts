import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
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
import { NotificationType } from '../generated/client';
import { PrismaService } from '../prisma.service';
import {
  NotificationListDto,
  NOTIFICATIONS_SHOWN,
  ReadNotificationsDto,
} from './notifications.dto';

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
  @ApiOperation({ summary: 'What the user of a company was told lately' })
  @ApiResponse({ status: 200, type: NotificationListDto })
  async list(@CurrentUserId() userId: string): Promise<NotificationListDto> {
    const membership = await membershipOf(this.prisma, userId);
    const rows = await this.prisma.notification.findMany({
      where: {
        userId,
        // Told while they could see the profile, which may be over
        profileData: await this.access.readable(userId),
        ...(!membership?.role && {
          type: { not: NotificationType.REVISION_PROPOSED },
        }),
      },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: NOTIFICATIONS_SHOWN,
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
      },
    });
    return {
      items: rows.map(({ readAt, profileData, ...row }) => ({
        ...row,
        read: readAt !== null,
        profile: {
          id: profileData.id,
          title: profileData.title,
          employeeName: profileData.employee?.fullName ?? null,
        },
      })),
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
