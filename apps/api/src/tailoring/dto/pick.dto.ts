import { ApiProperty, ApiPropertyOptional, PickType } from '@nestjs/swagger';
import type { CheckedPick, PickedVacancy } from '../picking';
import {
  CreateTailoringDto,
  RequirementDto,
  TailoringAllowanceDto,
  TailoringJobDto,
  VacancyDto,
} from './tailoring.dto';

/** `updatedAt` is of the history here. */
export class CreatePickDto extends PickType(CreateTailoringDto, [
  'vacancy',
  'wishes',
  'language',
  'updatedAt',
] as const) {}

export class PickStatusDto extends TailoringAllowanceDto {
  @ApiPropertyOptional({
    type: () => TailoringJobDto,
    description:
      'The last request that was not dismissed; earlier ones are kept for a while too',
  })
  job?: TailoringJobDto;
}

export class PickRequirementDto extends PickType(RequirementDto, [
  'id',
  'text',
  'kind',
] as const) {}

export class PickVacancyDto
  extends PickType(VacancyDto, ['title', 'company', 'language'] as const)
  implements PickedVacancy
{
  @ApiProperty({ type: () => PickRequirementDto, isArray: true })
  requirements: PickRequirementDto[];
}

export class PickedPlaceDto implements CheckedPick {
  @ApiProperty({
    description:
      'A JSON Pointer into the history: an entry, or an item of its highlights, whose entry is always there too',
    example: '/work/0/highlights/2',
  })
  path: string;

  @ApiProperty({
    description:
      'The item, or the name of the entry (may be empty): finds it again when the history was saved since',
  })
  text: string;

  @ApiProperty({ type: [String], description: 'The requirements it shows' })
  requirementIds: string[];

  @ApiProperty({ description: 'May be empty' })
  reason: string;
}

/** Suggestions only: the client makes the resume of what the user keeps. */
export class PickDto {
  @ApiProperty({
    format: 'date-time',
    description: '`updatedAt` of the history the places are of',
  })
  experienceUpdatedAt: string;

  @ApiProperty({ type: () => PickVacancyDto })
  vacancy: PickVacancyDto;

  @ApiPropertyOptional({
    description: 'The vacancy at `/api/vacancies`, unless it was deleted there',
  })
  vacancyId?: string;

  @ApiProperty({ type: () => PickedPlaceDto, isArray: true })
  picks: PickedPlaceDto[];
}
