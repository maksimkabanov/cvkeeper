import { ApiProperty, PickType } from '@nestjs/swagger';
import { IsEnum } from 'class-validator';

import { PlanCode, PlanRequestSource } from '../generated/client';
import { PlanRequest } from '../generated/dto/plan_request';

export class AddPlanRequestDto {
  @ApiProperty({ enum: PlanCode, enumName: 'PlanCode' })
  @IsEnum(PlanCode)
  plan!: PlanCode;

  @ApiProperty({
    enum: PlanRequestSource,
    enumName: 'PlanRequestSource',
    description: 'The limit that led to the plans, or the account page',
  })
  @IsEnum(PlanRequestSource)
  source!: PlanRequestSource;
}

export class PlanOfferDto {
  @ApiProperty({ enum: PlanCode, enumName: 'PlanCode' })
  plan!: PlanCode;

  @ApiProperty({
    description:
      'A month in euro cents: with VAT for a person, without it for a company',
  })
  priceCents!: number;

  @ApiProperty({ description: 'The user has asked for it' })
  requested!: boolean;
}

export class PlanOffersDto {
  @ApiProperty({ type: () => [PlanOfferDto] })
  plans!: PlanOfferDto[];

  @ApiProperty({
    type: () => [PlanOfferDto],
    description: 'Of use only to people of a company',
  })
  companyPlans!: PlanOfferDto[];
}

/** A request as the admin sees it. */
export class AdminPlanRequestDto extends PickType(PlanRequest, [
  'id',
  'priceCents',
  'createdAt',
] as const) {
  @ApiProperty({ enum: PlanCode, enumName: 'PlanCode' })
  plan!: PlanCode;

  @ApiProperty({ enum: PlanRequestSource, enumName: 'PlanRequestSource' })
  source!: PlanRequestSource;

  @ApiProperty()
  name!: string;

  @ApiProperty()
  email!: string;
}

export class PlanRequestTotalDto {
  @ApiProperty({ enum: PlanCode, enumName: 'PlanCode' })
  plan!: PlanCode;

  @ApiProperty()
  count!: number;
}

export class PlanRequestsPageDto {
  @ApiProperty({ type: () => [AdminPlanRequestDto] })
  items!: AdminPlanRequestDto[];

  @ApiProperty({
    type: String,
    nullable: true,
    description: 'Pass as `cursor` for the next page; null on the last one',
  })
  nextCursor!: string | null;

  @ApiProperty({
    type: () => [PlanRequestTotalDto],
    description: 'Requests of each plan, on every page together',
  })
  totals!: PlanRequestTotalDto[];
}
