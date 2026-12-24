import { ApiProperty, ApiPropertyOptional, PickType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsEnum,
  IsISO8601,
  IsNotEmpty,
  IsObject,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import { ProfileVisibility } from '../../generated/client';
import { JsonResumeDto } from './json-resume.dto';

export const PROFILE_DATA_TITLE_MAX_LENGTH = 200;
export const PROFILE_DATA_PROJECT_MAX_LENGTH = 200;
export const ID_MAX_LENGTH = 100;

export class CreateProfileDataDto {
  @ApiProperty({
    description: 'Title of the profile data',
    example: 'Software Engineer Resume Data',
    maxLength: PROFILE_DATA_TITLE_MAX_LENGTH,
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(PROFILE_DATA_TITLE_MAX_LENGTH)
  title: string;

  @ApiPropertyOptional({
    description:
      'The vacancy or project the record is meant for; empty when there is none',
    example: 'Acme, payments team',
    maxLength: PROFILE_DATA_PROJECT_MAX_LENGTH,
  })
  @ValidateIf((_object: object, value: unknown) => value !== undefined)
  @IsString()
  @MaxLength(PROFILE_DATA_PROJECT_MAX_LENGTH)
  project?: string;

  @ApiProperty({
    description:
      'A JSON Resume document (https://jsonresume.org/schema). Fields outside the specification are rejected.',
    type: () => JsonResumeDto,
    example: { basics: { name: 'John Doe' } },
  })
  @IsObject()
  @ValidateNested()
  @Type(() => JsonResumeDto)
  content: JsonResumeDto;

  @ApiPropertyOptional({
    type: String,
    nullable: true,
    description:
      'The employee of the company whose resume it is; null for nobody. Only for records of a company',
  })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(ID_MAX_LENGTH)
  employeeId?: string | null;

  @ApiPropertyOptional({
    enum: ProfileVisibility,
    enumName: 'ProfileVisibility',
    description:
      'Whether the employee whose resume it is reads it in their account; INTERNAL when not given',
  })
  @ValidateIf((_object: object, value: unknown) => value !== undefined)
  @IsEnum(ProfileVisibility)
  visibility?: ProfileVisibility;
}

export class UpdateProfileDataDto {
  @ApiPropertyOptional({
    description: 'Title of the profile data',
    example: 'Updated Resume Data',
    maxLength: PROFILE_DATA_TITLE_MAX_LENGTH,
  })
  @ValidateIf((_object: object, value: unknown) => value !== undefined)
  @IsString()
  @IsNotEmpty()
  @MaxLength(PROFILE_DATA_TITLE_MAX_LENGTH)
  title?: string;

  @ApiPropertyOptional({
    description:
      'The vacancy or project the record is meant for; empty when there is none',
    example: 'Acme, payments team',
    maxLength: PROFILE_DATA_PROJECT_MAX_LENGTH,
  })
  @ValidateIf((_object: object, value: unknown) => value !== undefined)
  @IsString()
  @MaxLength(PROFILE_DATA_PROJECT_MAX_LENGTH)
  project?: string;

  @ApiPropertyOptional({
    description:
      'A JSON Resume document that replaces the stored one as a whole (no merge). Fields outside the specification are rejected.',
    type: () => JsonResumeDto,
    example: { basics: { name: 'John Doe Jr.' } },
  })
  @ValidateIf((_object: object, value: unknown) => value !== undefined)
  @IsObject()
  @ValidateNested()
  @Type(() => JsonResumeDto)
  content?: JsonResumeDto;

  @ApiPropertyOptional({
    type: String,
    nullable: true,
    description:
      'The employee of the company whose resume it is; null for nobody. Only for records of a company',
  })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(ID_MAX_LENGTH)
  employeeId?: string | null;

  @ApiPropertyOptional({
    enum: ProfileVisibility,
    enumName: 'ProfileVisibility',
    description:
      'Whether the employee whose resume it is reads it in their account. Needs employeeId in the same request; another employee starts with INTERNAL',
  })
  @ValidateIf((_object: object, value: unknown) => value !== undefined)
  @IsEnum(ProfileVisibility)
  visibility?: ProfileVisibility;

  @ApiPropertyOptional({
    type: 'string',
    format: 'date-time',
    description:
      '`updatedAt` of the record the change started from: a record changed since then gets 409 and stays as it is. Without it the change is stored over whatever is there.',
  })
  @ValidateIf((_object: object, value: unknown) => value !== undefined)
  @IsString()
  @IsISO8601({ strict: true })
  // ISO 8601 has forms `Date` cannot read, such as 2026-W01
  @Matches(/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(\.\d{1,3})?Z$/, {
    message: 'updatedAt must be a time in UTC as the api returns it',
  })
  updatedAt?: string;
}

/** The names of a copy; the document is the one of the source. */
export class DuplicateProfileDataDto extends PickType(UpdateProfileDataDto, [
  'title',
  'project',
] as const) {}
