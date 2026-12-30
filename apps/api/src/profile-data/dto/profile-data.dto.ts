import {
  ApiProperty,
  ApiPropertyOptional,
  OmitType,
  PickType,
} from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsNotEmpty,
  IsObject,
  IsOptional,
  IsString,
  MaxLength,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import { EmployeeAccess, ProfileVisibility } from '../../generated/client';
import { ProfileData } from '../../generated/dto/profile_data';
import { ResumeLookDto } from '../../resume-settings/resume-settings.dto';
import { IsVersion } from './is-version';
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
    description: 'What the resume looks like. It has no look when not given',
    type: () => ResumeLookDto,
  })
  @ValidateIf((_object: object, value: unknown) => value !== undefined)
  @IsObject()
  @ValidateNested()
  @Type(() => ResumeLookDto)
  look?: ResumeLookDto;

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

  @ApiPropertyOptional({
    enum: EmployeeAccess,
    enumName: 'EmployeeAccess',
    description:
      'EDIT lets the employee who sees it propose changes; READ when not given',
  })
  @ValidateIf((_object: object, value: unknown) => value !== undefined)
  @IsEnum(EmployeeAccess)
  employeeAccess?: EmployeeAccess;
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
    description:
      'What the resume looks like, also to the readers of links that follow the record. Replaces the stored look as a whole',
    type: () => ResumeLookDto,
  })
  @ValidateIf((_object: object, value: unknown) => value !== undefined)
  @IsObject()
  @ValidateNested()
  @Type(() => ResumeLookDto)
  look?: ResumeLookDto;

  @ApiPropertyOptional({
    description:
      'Deletes the links to the record in the same change, so that no reader sees it. A refused change deletes none',
  })
  @ValidateIf((_object: object, value: unknown) => value !== undefined)
  @IsBoolean()
  closeLinks?: boolean;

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
    enum: EmployeeAccess,
    enumName: 'EmployeeAccess',
    description:
      'EDIT lets the employee who sees it propose changes. Needs employeeId in the same request; another employee starts with READ',
  })
  @ValidateIf((_object: object, value: unknown) => value !== undefined)
  @IsEnum(EmployeeAccess)
  employeeAccess?: EmployeeAccess;

  @ApiPropertyOptional({
    type: 'string',
    format: 'date-time',
    description:
      '`updatedAt` of the record the change started from: a record changed since then gets 409 and stays as it is. Without it the change is stored over whatever is there.',
  })
  @ValidateIf((_object: object, value: unknown) => value !== undefined)
  @IsVersion()
  updatedAt?: string;
}

/** The names of a copy; the document is the one of the source. */
export class DuplicateProfileDataDto extends PickType(UpdateProfileDataDto, [
  'title',
  'project',
] as const) {}

/** Whose resume a record of a company is. */
export class ProfileEmployeeDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  fullName: string;
}

/** A record as its user gets it. */
export class ProfileDataDto extends OmitType(ProfileData, ['look'] as const) {
  @ApiProperty({
    type: () => ResumeLookDto,
    nullable: true,
    description: 'What the resume looks like; null until a look is saved',
  })
  look: ResumeLookDto | null;

  @ApiProperty({
    type: () => ProfileEmployeeDto,
    nullable: true,
    description: 'Whose resume it is, in a company; null when nobody is chosen',
  })
  employee: ProfileEmployeeDto | null;
}
