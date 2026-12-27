import { ApiProperty } from '@nestjs/swagger';
import { IsIn } from 'class-validator';
import { PERIODS, type PeriodLength } from './periods';

export class StepsQueryDto {
  @ApiProperty({ enum: PERIODS })
  @IsIn(PERIODS)
  by!: PeriodLength;
}

/** Visits of a period, and what became of the accounts made in it. */
export class StepsRowDto {
  @ApiProperty({ description: 'First day of the period, in UTC' })
  from!: string;

  @ApiProperty({
    type: Number,
    nullable: true,
    description: 'Visits of the site, not people; null: not counted yet then',
  })
  visits!: number | null;

  @ApiProperty({
    type: Number,
    nullable: true,
    description: 'Openings of the sign-up form; null: not counted yet then',
  })
  signUpForms!: number | null;

  @ApiProperty({ description: 'Accounts made, deleted ones too' })
  accounts!: number;

  @ApiProperty({ description: 'Of them: the email is confirmed' })
  confirmed!: number;

  @ApiProperty({ description: 'Of them: has a profile now' })
  profiles!: number;

  @ApiProperty({ description: 'Of them: imported a file' })
  imports!: number;

  @ApiProperty({ description: 'Of them: made a PDF' })
  prints!: number;

  @ApiProperty({
    type: Number,
    nullable: true,
    description:
      'Of them: known to have come back a week after the sign-up or later; null: a week has not passed for all',
  })
  returned!: number | null;
}

export class StepsSourceDto {
  @ApiProperty()
  source!: string;

  @ApiProperty()
  visits!: number;
}

export class StepsDto {
  @ApiProperty({ type: () => [StepsRowDto], description: 'Newest first' })
  rows!: StepsRowDto[];

  @ApiProperty({
    type: () => [StepsSourceDto],
    description: 'Where the visits of all rows came from, most first',
  })
  sources!: StepsSourceDto[];
}
