import { ApiProperty, ApiPropertyOptional, PickType } from '@nestjs/swagger';
import { IsString, Matches, MaxLength } from 'class-validator';
import { LETTER_MAX_LENGTH } from '../letter';
import {
  CreateTailoringDto,
  TailoringAllowanceDto,
  TailoringJobDto,
} from './tailoring.dto';

export class CreateLetterDto extends PickType(CreateTailoringDto, [
  'profileId',
  'vacancy',
  'wishes',
] as const) {}

export class LetterSummaryDto extends TailoringJobDto {
  @ApiProperty({ type: String, format: 'date-time' })
  createdAt: Date;

  @ApiPropertyOptional({
    description: 'The title of the vacancy, once it is read; may be empty',
  })
  title?: string;

  @ApiPropertyOptional({
    description: 'The company of the vacancy, once it is read; may be empty',
  })
  company?: string;
}

export class LettersDto extends TailoringAllowanceDto {
  @ApiProperty({
    type: () => [LetterSummaryDto],
    description: 'The letters of the profile that are kept, newest first',
  })
  items: LetterSummaryDto[];
}

export class LetterTextDto {
  @ApiProperty({ maxLength: LETTER_MAX_LENGTH })
  @IsString()
  @Matches(/\S/, { message: 'text must not be blank' })
  @MaxLength(LETTER_MAX_LENGTH)
  text: string;
}

export class LetterDto extends LetterTextDto {
  @ApiProperty()
  id: string;

  @ApiProperty({ description: 'The title of the vacancy; may be empty' })
  title: string;

  @ApiProperty({ description: 'The company of the vacancy; may be empty' })
  company: string;

  @ApiProperty({
    type: [String],
    description:
      'Technologies the letter named when it was written, and the profile does not',
  })
  toCheck: string[];
}

export class LastVacancyDto {
  @ApiProperty({
    description:
      'The vacancy the user asked about last, while it is kept; else empty',
  })
  text: string;
}
