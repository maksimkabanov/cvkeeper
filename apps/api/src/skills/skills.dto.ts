import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateIf,
} from 'class-validator';
import { JSON_RESUME_LIMITS } from '../profile-data/dto/json-resume.dto';

export const SKILL_LEVEL_MAX = 5;
/** Those of one person; more than anybody can keep in order. */
export const SKILLS_MAX = 500;
export const SKILL_GROUPS_MAX = 50;
/** As long as a keyword of a resume, which it becomes. */
export const SKILL_NAME_MAX = JSON_RESUME_LIMITS.tag;
export const SKILL_GROUP_NAME_MAX = JSON_RESUME_LIMITS.shortText;

const trimmed = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

const trimmedEach = ({ value }: { value: unknown }) =>
  Array.isArray(value) ? value.map((item) => trimmed({ value: item })) : value;

export class SkillDto {
  @ApiProperty()
  id: string;

  @ApiProperty({
    description: 'The same for every spelling of one technology',
    example: 'react',
  })
  key: string;

  @ApiProperty({
    type: [String],
    description:
      'Its spellings, in lower case without spaces, dots, `-` and `_`',
    example: ['react', 'reactjs'],
  })
  spellings: string[];

  @ApiProperty({ example: 'React' })
  name: string;

  @ApiProperty({
    type: 'integer',
    nullable: true,
    minimum: 1,
    maximum: SKILL_LEVEL_MAX,
    description: 'Null while the person has not set it',
  })
  level: number | null;
}

export class SkillGroupDto {
  @ApiProperty()
  id: string;

  @ApiProperty({ example: 'Frontend' })
  name: string;

  @ApiProperty({
    type: [String],
    description: 'In their order; a skill may be in several groups',
  })
  skillIds: string[];
}

export class SkillListDto {
  @ApiProperty({ type: [SkillDto] })
  skills: SkillDto[];

  @ApiProperty({ type: [SkillGroupDto] })
  groups: SkillGroupDto[];
}

export class AddSkillsDto {
  @ApiProperty({
    type: [String],
    minItems: 1,
    maxItems: 50,
    description: 'One that is in the list already is not added again',
  })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(50)
  @Transform(trimmedEach)
  @IsString({ each: true })
  @IsNotEmpty({ each: true })
  @MaxLength(SKILL_NAME_MAX, { each: true })
  names: string[];

  @ApiPropertyOptional({ description: 'The group to put them into' })
  @IsOptional()
  @IsString()
  groupId?: string;
}

export class UpdateSkillDto {
  @ApiPropertyOptional({ minLength: 1, maxLength: SKILL_NAME_MAX })
  @ValidateIf((_, value) => value !== undefined)
  @Transform(trimmed)
  @IsString()
  @IsNotEmpty()
  @MaxLength(SKILL_NAME_MAX)
  name?: string;

  @ApiPropertyOptional({
    type: 'integer',
    nullable: true,
    minimum: 1,
    maximum: SKILL_LEVEL_MAX,
    description: 'Null takes the level away',
  })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(SKILL_LEVEL_MAX)
  level?: number | null;
}

export class CreateSkillGroupDto {
  @ApiProperty({ minLength: 1, maxLength: SKILL_GROUP_NAME_MAX })
  @Transform(trimmed)
  @IsString()
  @IsNotEmpty()
  @MaxLength(SKILL_GROUP_NAME_MAX)
  name: string;
}

export class UpdateSkillGroupDto {
  @ApiPropertyOptional({ minLength: 1, maxLength: SKILL_GROUP_NAME_MAX })
  @ValidateIf((_, value) => value !== undefined)
  @Transform(trimmed)
  @IsString()
  @IsNotEmpty()
  @MaxLength(SKILL_GROUP_NAME_MAX)
  name?: string;

  @ApiPropertyOptional({
    type: [String],
    maxItems: SKILLS_MAX,
    description: 'All skills of the group in their order',
  })
  @ValidateIf((_, value) => value !== undefined)
  @IsArray()
  @ArrayMaxSize(SKILLS_MAX)
  @IsString({ each: true })
  skillIds?: string[];
}
