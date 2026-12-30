import { ApiProperty } from '@nestjs/swagger';
import { ArrayMaxSize, IsArray, IsString, MaxLength } from 'class-validator';
import { NotificationType } from '../generated/client';
import { PAGE_LIMIT_MAX } from '../pagination/pagination';
import { ID_MAX_LENGTH } from '../profile-data/dto/profile-data.dto';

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
    description: 'Newest first',
  })
  items: NotificationDto[];

  @ApiProperty({
    type: String,
    nullable: true,
    description: 'Pass as `cursor` for the next page; null on the last one',
  })
  nextCursor: string | null;

  @ApiProperty({ description: 'New ones, on all pages together' })
  unread: number;
}

export class ReadNotificationsDto {
  @ApiProperty({ type: [String], maxItems: PAGE_LIMIT_MAX })
  @IsArray()
  @ArrayMaxSize(PAGE_LIMIT_MAX)
  @IsString({ each: true })
  @MaxLength(ID_MAX_LENGTH, { each: true })
  ids: string[];
}
