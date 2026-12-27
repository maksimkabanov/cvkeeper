import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsDate,
  IsEnum,
  IsOptional,
  ValidateIf,
  ValidateNested,
} from 'class-validator';

import { PlanCode } from '../../generated/client';
import { DurationDto } from './duration';

export class GivePlanDto {
  @ApiProperty({ enum: PlanCode, enumName: 'PlanCode' })
  @IsEnum(PlanCode)
  plan!: PlanCode;

  @ApiPropertyOptional({
    type: () => DurationDto,
    description: 'From now on; without it the plan has no end',
  })
  @IsOptional()
  @ValidateNested()
  @Type(() => DurationDto)
  duration?: DurationDto;
}

export class TakePlanQueryDto {
  @ApiProperty({
    enum: PlanCode,
    enumName: 'PlanCode',
    description: 'The plan the admin saw: tells one of a company from others',
  })
  @IsEnum(PlanCode)
  plan!: PlanCode;
}

/** The plan the person was told about, as it was named in `newPlans`. */
export class SeenPlanDto {
  @ApiProperty({ enum: PlanCode, enumName: 'PlanCode' })
  @IsEnum(PlanCode)
  plan!: PlanCode;

  @ApiProperty({
    type: String,
    format: 'date-time',
    nullable: true,
    description:
      'As it was shown: with another end it was given anew since, and the person does not know',
  })
  @ValidateIf((_, value) => value !== null)
  @Type(() => Date)
  @IsDate()
  endsAt!: Date | null;
}

/** A plan an account has now. */
export class AccountPlanDto {
  @ApiProperty({ enum: PlanCode, enumName: 'PlanCode' })
  plan!: PlanCode;

  @ApiProperty({
    type: String,
    format: 'date-time',
    nullable: true,
    description: 'null when it has no end',
  })
  endsAt!: Date | null;
}
