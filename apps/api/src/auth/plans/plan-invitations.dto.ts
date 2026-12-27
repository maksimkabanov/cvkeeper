import { ApiProperty, PickType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsDefined,
  IsEnum,
  IsInt,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';

import { PlanCode } from '../../generated/client';
import { PlanInvitation } from '../../generated/dto/plan_invitation';
import { DurationDto } from './duration';
import { WRONG_KINDS } from './plan-kind';

export const INVITATION_USES_MAX = 10_000;

export class AddPlanInvitationDto {
  @ApiProperty({ enum: PlanCode, enumName: 'PlanCode' })
  @IsEnum(PlanCode)
  plan!: PlanCode;

  @ApiProperty({
    type: () => DurationDto,
    description: 'How long each person gets the plan for',
  })
  // Without it a missing value would pass: `ValidateNested` skips it
  @IsDefined()
  @ValidateNested()
  @Type(() => DurationDto)
  duration!: DurationDto;

  @ApiProperty({ minimum: 1, maximum: INVITATION_USES_MAX })
  @IsInt()
  @Min(1)
  @Max(INVITATION_USES_MAX)
  maxUses!: number;

  @ApiProperty({
    type: () => DurationDto,
    description: 'How long the link can be accepted, from now on',
  })
  @IsDefined()
  @ValidateNested()
  @Type(() => DurationDto)
  openFor!: DurationDto;
}

/** An invitation as the admin sees it. */
export class AdminPlanInvitationDto extends PickType(PlanInvitation, [
  'id',
  'code',
  'plan',
  'maxUses',
  'uses',
  'expiresAt',
  'createdAt',
] as const) {
  @ApiProperty({ type: () => DurationDto })
  duration!: DurationDto;

  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  revokedAt!: Date | null;
}

export class PlanInvitationsPageDto {
  @ApiProperty({ type: () => [AdminPlanInvitationDto] })
  items!: AdminPlanInvitationDto[];

  @ApiProperty({
    type: String,
    nullable: true,
    description: 'Pass as `cursor` for the next page; null on the last one',
  })
  nextCursor!: string | null;
}

/** An invitation as whoever has its link sees it. */
export class PlanInvitationDto {
  @ApiProperty({ enum: PlanCode, enumName: 'PlanCode' })
  plan!: PlanCode;

  @ApiProperty({ type: () => DurationDto })
  duration!: DurationDto;

  @ApiProperty({ format: 'date-time', description: 'Accept it before' })
  expiresAt!: Date;

  @ApiProperty({
    description: 'false when it ended, was stopped or everyone it was for came',
  })
  open!: boolean;
}

const REFUSALS = ['INVITATION_USED', 'NOTHING_TO_ADD', ...WRONG_KINDS] as const;

/** Body of the 409 of an invitation, so clients can say why. */
export class InvitationRefusedDto {
  @ApiProperty({ example: 409 })
  statusCode!: number;

  @ApiProperty()
  message!: string;

  @ApiProperty({
    enum: REFUSALS,
    description:
      'INVITATION_USED: this person accepted it before; NOTHING_TO_ADD: they have this plan or a better one without an end; the others as in `WrongPlanKindDto`',
  })
  code!: (typeof REFUSALS)[number];
}
