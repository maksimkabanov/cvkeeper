import { ApiProperty } from '@nestjs/swagger';

class VacancyProfileDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  title: string;

  @ApiProperty()
  project: string;
}

class VacancyTailoringDto {
  @ApiProperty()
  profileId: string;

  @ApiProperty({ description: 'The title of the profile' })
  profileTitle: string;
}

class VacancyLetterDto extends VacancyTailoringDto {
  @ApiProperty({ description: 'The id of the letter' })
  id: string;
}

export class VacancySummaryDto {
  @ApiProperty()
  id: string;

  @ApiProperty({ description: 'May be empty' })
  title: string;

  @ApiProperty({ description: 'May be empty' })
  company: string;

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt: Date;

  @ApiProperty({
    type: String,
    format: 'date-time',
    description: 'When edits or a letter were last made for it',
  })
  usedAt: Date;

  @ApiProperty({
    type: () => VacancyProfileDto,
    isArray: true,
    description: 'Profiles the edits were saved into, the last one first',
  })
  profiles: VacancyProfileDto[];

  @ApiProperty({
    type: () => VacancyTailoringDto,
    isArray: true,
    description: 'Edits that wait for a decision, as long as they are kept',
  })
  tailorings: VacancyTailoringDto[];

  @ApiProperty({
    type: () => VacancyLetterDto,
    isArray: true,
    description: 'Letters for it, as long as they are kept',
  })
  letters: VacancyLetterDto[];

  @ApiProperty({ description: 'There are more of them than are named here' })
  more: boolean;
}

export class KeptVacancyDto extends VacancySummaryDto {
  @ApiProperty()
  text: string;
}

export class VacancyPageDto {
  @ApiProperty({ type: () => VacancySummaryDto, isArray: true })
  items: VacancySummaryDto[];

  @ApiProperty({
    type: String,
    nullable: true,
    description: 'Cursor of the next page; null on the last page',
  })
  nextCursor: string | null;
}
