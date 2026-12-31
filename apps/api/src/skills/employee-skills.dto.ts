import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateIf,
} from 'class-validator';
import { SKILL_LEVEL_MAX, SKILL_NAME_MAX } from './skills.dto';

export class EmployeeSkillDto {
  @ApiProperty({
    description: 'The same for every spelling of one technology',
    example: 'react',
  })
  key: string;

  @ApiProperty({ example: 'React' })
  name: string;

  @ApiProperty({
    type: 'integer',
    nullable: true,
    minimum: 1,
    maximum: SKILL_LEVEL_MAX,
    description: 'Null while no manager has set or approved one',
  })
  level: number | null;

  @ApiProperty({
    type: 'integer',
    nullable: true,
    minimum: 1,
    maximum: SKILL_LEVEL_MAX,
    description: 'What the employee proposes, until a manager decides',
  })
  proposedLevel: number | null;
}

export class EmployeeSkillsDto {
  @ApiProperty({
    type: [EmployeeSkillDto],
    description: 'What the profiles name and what has a level, by name',
  })
  skills: EmployeeSkillDto[];
}

class NamedSkillDto {
  @ApiProperty({
    example: 'React',
    maxLength: SKILL_NAME_MAX,
    description: 'In any usual spelling',
  })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @MaxLength(SKILL_NAME_MAX)
  @Matches(/[\p{L}\p{N}]/u, { message: 'name must hold a letter or a digit' })
  name: string;
}

export class ProposeSkillDto extends NamedSkillDto {
  @ApiProperty({
    type: 'integer',
    nullable: true,
    minimum: 1,
    maximum: SKILL_LEVEL_MAX,
    description: 'Null takes the proposal back',
  })
  @ValidateIf((_, value) => value !== null)
  @IsInt()
  @Min(1)
  @Max(SKILL_LEVEL_MAX)
  level: number | null;
}

export class SetEmployeeSkillDto extends NamedSkillDto {
  @ApiPropertyOptional({
    type: 'integer',
    nullable: true,
    minimum: 1,
    maximum: SKILL_LEVEL_MAX,
    description:
      'Null takes the level away; without it the level stays, as when a proposal is refused',
  })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(SKILL_LEVEL_MAX)
  level?: number | null;

  @ApiPropertyOptional({
    type: 'integer',
    minimum: 1,
    maximum: SKILL_LEVEL_MAX,
    description: 'The proposal this decides on, as the manager has seen it',
  })
  @ValidateIf((_, value) => value !== undefined)
  @IsInt()
  @Min(1)
  @Max(SKILL_LEVEL_MAX)
  proposedLevel?: number;
}

export class SkillProposalsDto {
  @ApiProperty()
  employeeId: string;

  @ApiProperty()
  fullName: string;

  @ApiProperty({ type: 'integer', description: 'Levels that wait' })
  count: number;
}
