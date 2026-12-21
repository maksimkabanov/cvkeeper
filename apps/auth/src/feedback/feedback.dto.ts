import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsIn,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

import { AdminPageQueryDto } from '../admin/admin.dto';
import { FeedbackType } from '../generated/client';

export const FEEDBACK_TEXT_MAX_LENGTH = 2000;

/** A page of the workplace as a pattern: ids are already `:id`, so none is stored. */
const PAGE = /^\/[\w/:-]{0,120}(\?(view|section)=[a-zA-Z]{1,30})?$/;
const VIEWPORT = /^\d{1,5}x\d{1,5}$/;
const VERSION = /^[\w.+-]{1,40}$/;

export class AddFeedbackDto {
  @ApiPropertyOptional({
    enum: FeedbackType,
    enumName: 'FeedbackType',
    default: FeedbackType.OTHER,
  })
  @IsOptional()
  @IsEnum(FeedbackType)
  type?: FeedbackType;

  @ApiProperty({ minLength: 1, maxLength: FEEDBACK_TEXT_MAX_LENGTH })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @MinLength(1)
  @MaxLength(FEEDBACK_TEXT_MAX_LENGTH)
  text!: string;

  @ApiProperty({
    example: '/profiles/:id?view=page',
    pattern: PAGE.source,
    description: 'The page it was sent from, without ids',
  })
  @Matches(PAGE)
  page!: string;

  @ApiProperty({ example: '1440x800', pattern: VIEWPORT.source })
  @Matches(VIEWPORT)
  viewport!: string;

  @ApiProperty({ example: 'v149', pattern: VERSION.source })
  @Matches(VERSION)
  version!: string;
}

export const FEEDBACK_STATES = ['open', 'fixed'] as const;
export type FeedbackState = (typeof FEEDBACK_STATES)[number];

/** `?state=&limit=&cursor=` of the list for the admin. */
export class FeedbackQueryDto extends AdminPageQueryDto {
  @ApiPropertyOptional({
    enum: FEEDBACK_STATES,
    description: 'Omit for all of it',
  })
  @IsOptional()
  @IsIn(FEEDBACK_STATES)
  state?: FeedbackState;
}

export class MarkFeedbackDto {
  @ApiProperty({ description: 'false opens it again' })
  @IsBoolean()
  fixed!: boolean;
}

/** Feedback as the admin sees it. */
export class AdminFeedbackDto {
  @ApiProperty()
  id!: string;

  @ApiProperty({ enum: FeedbackType, enumName: 'FeedbackType' })
  type!: FeedbackType;

  @ApiProperty()
  text!: string;

  @ApiProperty({ example: '/profiles/:id?view=page' })
  page!: string;

  @ApiProperty({ description: 'Language of the interface' })
  language!: string;

  @ApiProperty({ description: 'The `User-Agent` of the browser' })
  browser!: string;

  @ApiProperty({ example: '1440x800' })
  viewport!: string;

  @ApiProperty({ example: 'v149' })
  version!: string;

  @ApiProperty()
  createdAt!: Date;

  @ApiProperty({ type: Date, nullable: true })
  fixedAt!: Date | null;

  @ApiProperty()
  name!: string;

  @ApiProperty()
  email!: string;
}

export class FeedbackPageDto {
  @ApiProperty({ type: () => [AdminFeedbackDto] })
  items!: AdminFeedbackDto[];

  @ApiProperty({
    type: String,
    nullable: true,
    description: 'Pass as `cursor` for the next page; null on the last one',
  })
  nextCursor!: string | null;

  @ApiProperty({ description: 'Not fixed yet, whatever the query asks for' })
  open!: number;
}
