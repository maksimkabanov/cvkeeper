import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsEnum,
  IsNotEmpty,
  IsObject,
  IsString,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import { EmployeeAccess, ProfileVisibility } from '../../generated/client';
import { ResumeLookDto } from '../../resume-settings/resume-settings.dto';
import {
  ID_MAX_LENGTH,
  PROFILE_DATA_PROJECT_MAX_LENGTH,
} from './profile-data.dto';

/** More than any plan allows to have. */
export const CHOSEN_PROFILES_MAX = 2000;

/**
 * Copies are made in one transaction that holds back the other changes of the
 * company: 900 with the largest photos took 14 seconds on a fast machine.
 */
export const COPIES_MAX = 200;

export class ChangeLooksDto {
  @ApiProperty({
    type: [String],
    minItems: 1,
    maxItems: CHOSEN_PROFILES_MAX,
    description:
      'Those the user may not change, or that are gone, are left out',
  })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(CHOSEN_PROFILES_MAX)
  @IsString({ each: true })
  @MaxLength(ID_MAX_LENGTH, { each: true })
  profileIds: string[];

  @ApiProperty({
    type: () => ResumeLookDto,
    description:
      'Replaces the look of each. A resume keeps the language it has; one without any gets that of its text, or the one given here when the text does not tell it',
  })
  @IsObject()
  @ValidateNested()
  @Type(() => ResumeLookDto)
  look: ResumeLookDto;
}

export class ProfileOfEmployeeDto {
  @ApiProperty({ maxLength: ID_MAX_LENGTH })
  @IsString()
  @IsNotEmpty()
  @MaxLength(ID_MAX_LENGTH)
  id: string;

  @ApiProperty({
    maxLength: ID_MAX_LENGTH,
    description: 'Whose resume it was when it was chosen',
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(ID_MAX_LENGTH)
  employeeId: string;
}

export class ShareProfilesDto {
  @ApiProperty({
    type: () => [ProfileOfEmployeeDto],
    minItems: 1,
    maxItems: CHOSEN_PROFILES_MAX,
    description:
      'Those that are gone, or have another employee by now, are left out',
  })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(CHOSEN_PROFILES_MAX)
  @ValidateNested({ each: true })
  @Type(() => ProfileOfEmployeeDto)
  profiles: ProfileOfEmployeeDto[];

  @ApiProperty({
    enum: ProfileVisibility,
    enumName: 'ProfileVisibility',
    description: 'Whether the employee whose resume it is sees it',
  })
  @IsEnum(ProfileVisibility)
  visibility: ProfileVisibility;

  @ApiProperty({
    enum: EmployeeAccess,
    enumName: 'EmployeeAccess',
    description: 'EDIT lets the employee who sees it propose changes',
  })
  @IsEnum(EmployeeAccess)
  employeeAccess: EmployeeAccess;
}

export class DuplicateProfilesDto {
  @ApiProperty({
    type: [String],
    minItems: 1,
    maxItems: COPIES_MAX,
    description: 'Those that are gone are left out',
  })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(COPIES_MAX)
  @IsString({ each: true })
  @MaxLength(ID_MAX_LENGTH, { each: true })
  profileIds: string[];

  @ApiProperty({
    maxLength: PROFILE_DATA_PROJECT_MAX_LENGTH,
    description: 'The client or project the copies are for',
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(PROFILE_DATA_PROJECT_MAX_LENGTH)
  project: string;
}

export class DuplicatedProfilesDto {
  @ApiProperty({ description: 'How many copies were made' })
  profiles: number;
}

export class MarkMainDto {
  @ApiProperty()
  @IsBoolean()
  isMain: boolean;
}

export class ChangedProfilesDto {
  @ApiProperty({
    description: 'Records that are as asked now, also those that were before',
  })
  profiles: number;
}
