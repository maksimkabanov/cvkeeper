import { ApiProperty } from '@nestjs/swagger';
import { ArrayMaxSize, IsArray, IsString, MaxLength } from 'class-validator';
import { NotificationType } from '../generated/client';
import { ID_MAX_LENGTH } from '../profile-data/dto/profile-data.dto';

/** The latest ones the bell shows; older ones are of no use any more. */
export const NOTIFICATIONS_SHOWN = 50;

export class NotificationProfileDto {
  @ApiProperty() id: string;
  @ApiProperty() title: string;

  @ApiProperty({ type: String, nullable: true })
  employeeName: string | null;
}

export class NotificationDto {
  @ApiProperty()
  id: string;

  @ApiProperty({ enum: NotificationType, enumName: 'NotificationType' })
  type: NotificationType;

  @ApiProperty({ type: 'string', format: 'date-time' })
  createdAt: Date;

  @ApiProperty()
  read: boolean;

  @ApiProperty({
    type: () => NotificationProfileDto,
    description:
      'What it is about: a profile, or for `DRAFT_SENT` and `DRAFT_REJECTED` a draft of one',
  })
  profile: NotificationProfileDto;
}

export class NotificationListDto {
  @ApiProperty({
    type: () => [NotificationDto],
    description: `The latest ${NOTIFICATIONS_SHOWN}, newest first`,
  })
  items: NotificationDto[];
}

export class ReadNotificationsDto {
  @ApiProperty({ type: [String], maxItems: NOTIFICATIONS_SHOWN })
  @IsArray()
  @ArrayMaxSize(NOTIFICATIONS_SHOWN)
  @IsString({ each: true })
  @MaxLength(ID_MAX_LENGTH, { each: true })
  ids: string[];
}
