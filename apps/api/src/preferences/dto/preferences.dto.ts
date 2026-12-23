import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsIn,
  IsObject,
  Matches,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import {
  PROFILE_GROUPS,
  PROFILE_SORTS,
  type ProfileGroup,
  type ProfileSort,
} from '../../profile-data/profile-order';
import {
  RESUME_LANGUAGES,
  ResumeSettingsDto,
  type ResumeLanguage,
} from '../../resumes/dto/resume-settings.dto';
import { TEMPLATE_ID } from '../../resumes/dto/resume.dto';

const isGiven = (_object: object, value: unknown) => value !== undefined;

/** How the list of profiles is arranged. */
export class ProfileListPreferencesDto {
  @ApiProperty({ enum: PROFILE_SORTS })
  @IsIn(PROFILE_SORTS)
  sort: ProfileSort;

  @ApiPropertyOptional({
    enum: PROFILE_GROUPS,
    description: 'Left out: the list has no groups',
  })
  @ValidateIf(isGiven)
  @IsIn(PROFILE_GROUPS)
  group?: ProfileGroup;
}

/** How the user printed last. */
export class PrintPreferencesDto {
  @ApiPropertyOptional({ example: 'classic', pattern: TEMPLATE_ID.source })
  @ValidateIf(isGiven)
  @Matches(TEMPLATE_ID)
  templateId?: string;

  @ApiProperty({ type: () => ResumeSettingsDto })
  @IsObject()
  @ValidateNested()
  @Type(() => ResumeSettingsDto)
  settings: ResumeSettingsDto;
}

export class UpdatePreferencesDto {
  @ApiPropertyOptional({ type: () => ProfileListPreferencesDto })
  @ValidateIf(isGiven)
  @IsObject()
  @ValidateNested()
  @Type(() => ProfileListPreferencesDto)
  profileList?: ProfileListPreferencesDto;

  @ApiPropertyOptional({ type: () => PrintPreferencesDto })
  @ValidateIf(isGiven)
  @IsObject()
  @ValidateNested()
  @Type(() => PrintPreferencesDto)
  print?: PrintPreferencesDto;

  @ApiPropertyOptional({
    enum: RESUME_LANGUAGES,
    description: 'Language of the interface',
  })
  @ValidateIf(isGiven)
  @IsIn(RESUME_LANGUAGES)
  language?: ResumeLanguage;

  @ApiPropertyOptional({
    description: 'Ask before a change that readers of a shared resume see',
  })
  @ValidateIf(isGiven)
  @IsBoolean()
  warnAboutReaders?: boolean;
}

export class PreferencesDto {
  @ApiProperty({
    type: () => ProfileListPreferencesDto,
    nullable: true,
    description: 'null until the user has chosen',
  })
  profileList: ProfileListPreferencesDto | null;

  @ApiProperty({
    type: () => PrintPreferencesDto,
    nullable: true,
    description: 'null until the user has chosen',
  })
  print: PrintPreferencesDto | null;

  @ApiProperty({
    enum: RESUME_LANGUAGES,
    nullable: true,
    description: 'Language of the interface; null until the user has chosen',
  })
  language: ResumeLanguage | null;

  @ApiProperty({
    type: Boolean,
    nullable: true,
    description:
      'Ask before a change that readers of a shared resume see; null until the user has chosen',
  })
  warnAboutReaders: boolean | null;
}
