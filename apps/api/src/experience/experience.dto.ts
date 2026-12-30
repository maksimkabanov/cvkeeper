import { ApiProperty, ApiPropertyOptional, OmitType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsObject, ValidateIf, ValidateNested } from 'class-validator';
import { IsVersion } from '../profile-data/dto/is-version';
import { JsonResumeDto } from '../profile-data/dto/json-resume.dto';

/**
 * What a resume says of experience. Not whose it is: the history needs no name
 * and no contacts. Skills have a list of their own (`src/skills`).
 */
export class ExperienceContentDto extends OmitType(JsonResumeDto, [
  '$schema',
  'basics',
  'skills',
  'meta',
] as const) {}

export class ExperienceDto {
  @ApiProperty({ type: () => ExperienceContentDto })
  content: ExperienceContentDto;

  @ApiProperty({
    type: 'string',
    format: 'date-time',
    nullable: true,
    description: 'The version to send with a change; null until the first save',
  })
  updatedAt: Date | null;
}

export class SaveExperienceDto {
  @ApiProperty({
    description: 'Replaces the stored document as a whole',
    type: () => ExperienceContentDto,
  })
  @IsObject()
  @ValidateNested()
  @Type(() => ExperienceContentDto)
  content: ExperienceContentDto;

  @ApiPropertyOptional({
    type: 'string',
    format: 'date-time',
    description:
      '`updatedAt` of the version the change started from, left out for the first save. Another stored version gets 409 and stays as it is',
  })
  @ValidateIf((_object: object, value: unknown) => value !== undefined)
  @IsVersion()
  updatedAt?: string;
}
