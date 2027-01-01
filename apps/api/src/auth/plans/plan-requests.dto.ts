import { ApiProperty, PickType } from '@nestjs/swagger';
import { IsEnum } from 'class-validator';

import { PlanCode, PlanRequestSource } from '../../generated/client';
import { PlanRequest } from '../../generated/dto/plan_request';
import { AccountPlanDto } from './account-plans.dto';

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

  @ApiProperty({ description: 'The user has asked for it and waits' })
  requested!: boolean;

  @ApiProperty({
    type: String,
    format: 'date-time',
    nullable: true,
    description: 'When they asked; null when they do not wait for it',
  })
  requestedAt!: Date | null;

  @ApiProperty({
    description:
      'Who asks for it gets a month for free; false once they have had it',
  })
  freeMonth!: boolean;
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

/** The account that gets the plan asked for. */
export class PlanHolderDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  email!: string;

  @ApiProperty({
    type: String,
    nullable: true,
    description:
      'The company it owns, whose plan it is; null for an individual',
  })
  company!: string | null;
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

  @ApiProperty({
    type: () => [AccountPlanDto],
    description:
      'The plans the person, or their company, has now, the best first. Empty: Free.',
  })
  plans!: AccountPlanDto[];

  @ApiProperty({
    type: () => PlanHolderDto,
    nullable: true,
    description:
      'Who to give the plan: the person, or the owner of their company; null when it is not known now',
  })
  holder!: PlanHolderDto | null;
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
    description: 'Open requests of each plan, on every page together',
  })
  totals!: PlanRequestTotalDto[];
}
