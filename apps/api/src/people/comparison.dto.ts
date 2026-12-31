import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayNotEmpty,
  IsArray,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';
import { SKILL_NAME_MAX } from '../skills/skills.dto';
import { PEOPLE_MAX } from './people.dto';

export const COMPARED_SKILLS_MAX = 20;
/** Columns of a comparison nobody has chosen any for. */
export const COMMON_SKILLS = 8;
const ID_MAX_LENGTH = 64;

const trimmedAll = ({ value }: { value: unknown }): unknown =>
  Array.isArray(value)
    ? value.map((one: unknown) => (typeof one === 'string' ? one.trim() : one))
    : value;

export class ComparePeopleDto {
  @ApiProperty({ type: [String], minItems: 1, maxItems: PEOPLE_MAX })
  @IsArray()
  @ArrayNotEmpty()
  @ArrayMaxSize(PEOPLE_MAX)
  @IsString({ each: true })
  @MaxLength(ID_MAX_LENGTH, { each: true })
  employeeIds: string[];

  @ApiPropertyOptional({
    type: [String],
    maxItems: COMPARED_SKILLS_MAX,
    description: `Without it the ${COMMON_SKILLS} technologies most of them name`,
  })
  @IsOptional()
  @Transform(trimmedAll)
  @IsArray()
  @ArrayMaxSize(COMPARED_SKILLS_MAX)
  @IsString({ each: true })
  @MaxLength(SKILL_NAME_MAX, { each: true })
  @Matches(/[\p{L}\p{N}]/u, {
    each: true,
    message: 'each skill must hold a letter or a digit',
  })
  skills?: string[];
}

export class ComparedSkillDto {
  @ApiProperty({
    type: 'integer',
    nullable: true,
    description: 'Set or approved by a manager',
  })
  level: number | null;

  @ApiProperty({
    type: 'integer',
    nullable: true,
    description: 'What the employee proposes until a manager decides',
  })
  proposedLevel: number | null;

  @ApiProperty({ description: 'Whether any of their profiles names it' })
  named: boolean;

  @ApiProperty({
    description:
      'Months in the jobs and projects of all profiles, overlapping ones counted once; 0 when none has dates',
  })
  months: number;

  @ApiProperty({ description: 'Used in a job or a project that goes on' })
  current: boolean;

  @ApiProperty({
    type: String,
    nullable: true,
    example: '2022-03',
    description: 'The end of the last job or project; a year may stand alone',
  })
  lastUsed: string | null;
}

export class ComparedPersonDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  fullName: string;

  @ApiProperty({
    type: () => [ComparedSkillDto],
    description: 'In the order of `skills` of the comparison',
  })
  skills: ComparedSkillDto[];
}

export class ComparisonDto {
  @ApiProperty({
    type: [String],
    description: 'The columns; of two spellings of one technology the first',
  })
  skills: string[];

  @ApiProperty({
    type: [String],
    description: 'Other technologies of these people, the most common first',
  })
  others: string[];

  @ApiProperty({
    type: () => [ComparedPersonDto],
    description: 'In the order they were asked for',
  })
  people: ComparedPersonDto[];
}
