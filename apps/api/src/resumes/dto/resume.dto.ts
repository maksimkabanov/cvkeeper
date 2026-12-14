import { ApiProperty, ApiPropertyOptional, OmitType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsNotEmpty,
  IsObject,
  IsString,
  Matches,
  MaxLength,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import { Resume } from '../../generated/dto/resume';
import { ResumeSettingsDto } from './resume-settings.dto';

export const RESUME_TITLE_MAX_LENGTH = 200;

/** Id of a built-in template: its folder name in the renderer. */
export const TEMPLATE_ID = /^[a-z0-9-]{1,64}$/;

const isGiven = (_object: object, value: unknown) => value !== undefined;

export class CreateResumeDto {
  @ApiProperty({
    example: 'Backend engineer, Acme',
    maxLength: RESUME_TITLE_MAX_LENGTH,
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(RESUME_TITLE_MAX_LENGTH)
  title: string;

  @ApiProperty({
    description: 'Profile data of the same organization the resume shows',
  })
  @IsString()
  @IsNotEmpty()
  profileDataId: string;

  @ApiProperty({
    example: 'classic',
    pattern: TEMPLATE_ID.source,
    description: 'Id of a template from GET /api/render/templates',
  })
  @Matches(TEMPLATE_ID)
  templateId: string;

  @ApiPropertyOptional({ type: () => ResumeSettingsDto })
  @ValidateIf(isGiven)
  @IsObject()
  @ValidateNested()
  @Type(() => ResumeSettingsDto)
  settings?: ResumeSettingsDto;
}

export class UpdateResumeDto {
  @ApiPropertyOptional({ maxLength: RESUME_TITLE_MAX_LENGTH })
  @ValidateIf(isGiven)
  @IsString()
  @IsNotEmpty()
  @MaxLength(RESUME_TITLE_MAX_LENGTH)
  title?: string;

  @ApiPropertyOptional()
  @ValidateIf(isGiven)
  @IsString()
  @IsNotEmpty()
  profileDataId?: string;

  @ApiPropertyOptional({ example: 'classic', pattern: TEMPLATE_ID.source })
  @ValidateIf(isGiven)
  @Matches(TEMPLATE_ID)
  templateId?: string;

  @ApiPropertyOptional({
    type: () => ResumeSettingsDto,
    description: 'Replaces the stored settings as a whole (no merge)',
  })
  @ValidateIf(isGiven)
  @IsObject()
  @ValidateNested()
  @Type(() => ResumeSettingsDto)
  settings?: ResumeSettingsDto;
}

/** A stored resume, with its settings typed for the client. */
export class ResumeDto extends OmitType(Resume, ['settings'] as const) {
  @ApiProperty({ type: () => ResumeSettingsDto })
  settings: ResumeSettingsDto;
}

/** What a list shows of a resume. */
export class ResumeSummaryDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  title: string;

  @ApiProperty({ example: 'classic' })
  templateId: string;

  @ApiProperty({
    type: String,
    nullable: true,
    description: 'settings.accentColor; null when the template default is used',
  })
  accentColor: string | null;

  @ApiProperty({ type: 'string', format: 'date-time' })
  updatedAt: Date;

  @ApiProperty()
  profileDataId: string;

  @ApiProperty({ description: 'Title of the profile data the resume shows' })
  profileDataTitle: string;
}

export class ResumePageDto {
  @ApiProperty({ type: () => [ResumeSummaryDto] })
  items: ResumeSummaryDto[];

  @ApiProperty({
    type: String,
    nullable: true,
    description: 'Pass as `cursor` for the next page; null on the last page',
  })
  nextCursor: string | null;
}
