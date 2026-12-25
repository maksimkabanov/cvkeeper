import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsEnum, IsOptional, ValidateNested } from 'class-validator';

import { PlanCode } from '../generated/client';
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
