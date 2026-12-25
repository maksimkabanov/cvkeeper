import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { PLAN_CODES, type PlanCode } from './plans';

export class PlanPeriodDto {
  @ApiProperty({ enum: PLAN_CODES, enumName: 'HeldPlanCode' })
  plan: PlanCode;

  @ApiPropertyOptional({
    type: String,
    format: 'date-time',
    description: 'When it ends; absent when it has no end',
  })
  endsAt?: Date;
}

/** Things a user may have only so many of at a time. */
export class StockDto {
  @ApiProperty()
  limit: number;

  @ApiProperty({
    description: 'May be above the limit, after the end of a larger plan',
  })
  used: number;
}

/** Things a user may do only so often. */
export class FlowDto {
  @ApiProperty()
  limit: number;

  @ApiProperty({ description: 'Length of the period in days' })
  days: number;

  @ApiProperty()
  remaining: number;

  @ApiPropertyOptional({
    type: String,
    format: 'date-time',
    description:
      'When the whole limit is available again, if any of it is used',
  })
  renewsAt?: Date;
}

export class PlanLimitsDto {
  @ApiProperty({ type: () => StockDto })
  profiles: StockDto;

  @ApiProperty({ type: () => StockDto })
  links: StockDto;

  @ApiProperty({ type: () => FlowDto })
  parses: FlowDto;

  @ApiProperty({ type: () => FlowDto })
  prints: FlowDto;

  @ApiProperty({ type: () => FlowDto })
  aiActions: FlowDto;

  @ApiPropertyOptional({
    type: () => StockDto,
    description: 'Of a company only',
  })
  employees?: StockDto;
}

/** The plan of the user now. */
export class PlanDto extends PlanPeriodDto {
  @ApiProperty({
    description:
      'Whether the plan and the limits are those of the company, which all its people share',
  })
  company: boolean;

  @ApiPropertyOptional({
    type: () => PlanPeriodDto,
    description: 'The plan after `endsAt`; absent when that is FREE',
  })
  next?: PlanPeriodDto;

  @ApiProperty({ type: () => PlanLimitsDto })
  limits: PlanLimitsDto;
}
