import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsNotEmpty,
  IsObject,
  IsString,
  MaxLength,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import { JsonResumeDto } from './json-resume.dto';

export const PROFILE_DATA_TITLE_MAX_LENGTH = 200;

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
      'A JSON Resume document that replaces the stored one as a whole (no merge). Fields outside the specification are rejected.',
    type: () => JsonResumeDto,
    example: { basics: { name: 'John Doe Jr.' } },
  })
  @ValidateIf((_object: object, value: unknown) => value !== undefined)
  @IsObject()
  @ValidateNested()
  @Type(() => JsonResumeDto)
  content?: JsonResumeDto;
}
